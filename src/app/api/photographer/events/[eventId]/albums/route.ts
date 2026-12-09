import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import { CatalogError, createAlbum, createAlbumSchema } from "@/modules/catalog";

export async function POST(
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
    const parsed = createAlbumSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos para criar subálbum.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const album = await createAlbum({
      photographerId: guard.profile.id,
      eventId,
      name: parsed.data.name,
      sortOrder: parsed.data.sortOrder,
    });

    return NextResponse.json({ album }, { status: 201 });
  } catch (error) {
    if (error instanceof CatalogError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/photographer/events/[eventId]/albums POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível criar o subálbum." },
      { status: 500 },
    );
  }
}
