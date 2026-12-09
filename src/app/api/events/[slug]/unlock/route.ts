import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAccessCode } from "@/lib/access-code";
import {
  checkPrivateEventUnlockRateLimit,
  clearPrivateEventUnlockRateLimit,
  createPrivateEventCookieValue,
  getPrivateEventCookieName,
} from "@/lib/private-event-cookie";
import { getPublicEventBySlug } from "@/modules/catalog";
import { getPlatformSettings } from "@/modules/settings";

const unlockSchema = z.object({
  code: z.string().trim().min(1, "Informe a senha da galeria."),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    return NextResponse.json({ error: "Evento não encontrado." }, { status: 404 });
  }

  if (!event.isPrivate || !event.accessCodeHash) {
    return NextResponse.json({ unlocked: true });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  const rate = checkPrivateEventUnlockRateLimit(ip, event.id);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Muitas tentativas incorretas. Aguarde ${Math.ceil((rate.retryAfterSeconds ?? 60) / 60)} min para tentar novamente.`,
      },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = unlockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe o código de acesso." },
      { status: 400 },
    );
  }

  const valid = verifyAccessCode(parsed.data.code, event.accessCodeHash);
  if (!valid) {
    return NextResponse.json(
      { error: "Senha ou código de acesso inválido." },
      { status: 401 },
    );
  }

  clearPrivateEventUnlockRateLimit(ip, event.id);

  const settings = await getPlatformSettings();
  const ttlHours = settings.private_event_cookie_ttl_hours;

  const cookieValue = createPrivateEventCookieValue({
    eventId: event.id,
    accessCodeVersion: event.accessCodeVersion,
    ttlHours,
  });

  const response = NextResponse.json({ unlocked: true });
  response.cookies.set({
    name: getPrivateEventCookieName(event.id),
    value: cookieValue,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ttlHours * 60 * 60,
  });

  return response;
}
