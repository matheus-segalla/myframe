import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  CatalogError,
  deleteAlbum,
  updateAlbum,
  updateAlbumSchema,
} from "@/modules/catalog";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ eventId: string; albumId: string }> },
) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const { eventId, albumId } = await context.params;
    const body = await request.json();
    const parsed = updateAlbumSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para atualizar subálbum." },
        { status: 400 },
      );
    }

    const album = await updateAlbum({
      photographerId: guard.profile.id,
      eventId,
      albumId,
      name: parsed.data.name,
      sortOrder: parsed.data.sortOrder,
    });

    return NextResponse.json({ album });
  } catch (error) {
    if (error instanceof CatalogError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[albums PATCH] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar o subálbum." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ eventId: string; albumId: string }> },
) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const { eventId, albumId } = await context.params;
    await deleteAlbum({
      photographerId: guard.profile.id,
      eventId,
      albumId,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof CatalogError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[albums DELETE] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível remover o subálbum." },
      { status: 500 },
    );
  }
}
