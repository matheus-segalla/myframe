import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import {
  getPrivateEventCookieName,
  verifyPrivateEventCookieValue,
} from "@/lib/private-event-cookie";
import { getPublicEventBySlug } from "@/modules/catalog";
import { searchEventPhotosByFace } from "@/modules/face-recognition";

export const dynamic = "force-dynamic";

const MAX_SELFIE_BYTES = 5 * 1024 * 1024; // 5 MB
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

const embeddingBodySchema = z.object({
  consentAccepted: z.literal(true, {
    error: "É obrigatório aceitar o termo de consentimento LGPD para buscar.",
  }),
  embedding: z
    .array(z.number().finite())
    .min(128, "Vetor facial inválido.")
    .max(2048, "Vetor facial inválido."),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const event = await getPublicEventBySlug(slug);
  if (!event) {
    return NextResponse.json({ error: "Evento não encontrado." }, { status: 404 });
  }

  return NextResponse.json({
    allowFaceSearch: event.allowFaceSearch,
    provider: env.FACE_RECOGNITION_PROVIDER,
    clientExtractionSupported: env.FACE_RECOGNITION_PROVIDER !== "aws_rekognition",
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const startedAt = Date.now();
  const { slug } = await context.params;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    return NextResponse.json({ error: "Evento não encontrado." }, { status: 404 });
  }

  if (!event.allowFaceSearch) {
    return NextResponse.json(
      { error: "O reconhecimento facial está desativado para este evento." },
      { status: 403 },
    );
  }

  if (event.isPrivate) {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(getPrivateEventCookieName(event.id))?.value;
    const unlocked = verifyPrivateEventCookieValue({
      cookieValue: cookieVal,
      eventId: event.id,
      expectedAccessCodeVersion: event.accessCodeVersion,
    });

    if (!unlocked) {
      return NextResponse.json(
        { error: "Galeria privada. Informe a senha para acessar." },
        { status: 403 },
      );
    }
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  if (!checkRateLimit(`${ip}:${event.id}`)) {
    return NextResponse.json(
      { error: "Muitas buscas seguidas. Aguarde um minuto e tente novamente." },
      { status: 429 },
    );
  }

  const contentType = request.headers.get("content-type") || "";

  try {
    if (contentType.includes("application/json")) {
      const json = await request.json();
      const parsed = embeddingBodySchema.safeParse(json);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dados inválidos." },
          { status: 400 },
        );
      }

      const matches = await searchEventPhotosByFace({
        eventId: event.id,
        embedding: parsed.data.embedding,
      });

      return NextResponse.json({
        matchedPhotoIds: matches.map((m) => m.photoId),
        matches,
        totalMatches: matches.length,
        processingMs: Date.now() - startedAt,
      });
    }

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const consent = formData.get("consentAccepted");
      if (consent !== "true") {
        return NextResponse.json(
          { error: "É obrigatório aceitar o termo de consentimento LGPD para buscar." },
          { status: 400 },
        );
      }

      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Envie uma foto válida para reconhecimento." },
          { status: 400 },
        );
      }

      if (file.size === 0 || file.size > MAX_SELFIE_BYTES) {
        return NextResponse.json(
          { error: "A foto deve ter no máximo 5 MB." },
          { status: 400 },
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const imageBuffer = Buffer.from(arrayBuffer);

      const matches = await searchEventPhotosByFace({
        eventId: event.id,
        imageBuffer,
      });

      return NextResponse.json({
        matchedPhotoIds: matches.map((m) => m.photoId),
        matches,
        totalMatches: matches.length,
        processingMs: Date.now() - startedAt,
      });
    }

    return NextResponse.json(
      { error: "Formato de requisição não suportado." },
      { status: 415 },
    );
  } catch (err) {
    console.error("[api/events/[slug]/face-search POST] Erro:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Não foi possível processar o reconhecimento facial.",
      },
      { status: 500 },
    );
  }
}
