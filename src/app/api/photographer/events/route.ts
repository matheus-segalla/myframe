import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  createEventSchema,
  createPhotographerEvent,
  listPhotographerEvents,
} from "@/modules/catalog";

export async function GET() {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const events = await listPhotographerEvents(guard.profile.id);
  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos para criação do evento.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || null;

    const event = await createPhotographerEvent({
      photographerId: guard.profile.id,
      userId: guard.session.user.id,
      userEmail: guard.session.user.email,
      ipAddress,
      userAgent,
      input: parsed.data,
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("[api/photographer/events POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível criar o evento." },
      { status: 500 },
    );
  }
}
