import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  CatalogError,
  getPhotographerEventById,
  updateEventSchema,
  updatePhotographerEvent,
} from "@/modules/catalog";

export async function GET(
  _request: Request,
  context: { params: Promise<{ eventId: string }> },
) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { eventId } = await context.params;
  const event = await getPhotographerEventById(guard.profile.id, eventId);

  if (!event) {
    return NextResponse.json({ error: "Evento não encontrado." }, { status: 404 });
  }

  return NextResponse.json({ event });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ eventId: string }> },
) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const { eventId } = await context.params;
    const body = await request.json();
    const parsed = updateEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos ao atualizar evento.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const event = await updatePhotographerEvent({
      photographerId: guard.profile.id,
      eventId,
      input: parsed.data,
    });

    return NextResponse.json({ event });
  } catch (error) {
    if (error instanceof CatalogError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/photographer/events/[eventId] PATCH] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar o evento." },
      { status: 500 },
    );
  }
}
