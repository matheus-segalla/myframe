import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  createBatchSchema,
  createUploadBatch,
  UploadError,
} from "@/modules/uploads";

export async function POST(request: Request) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await request.json();
    const parsed = createBatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos para criação do lote.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const batch = await createUploadBatch({
      photographerId: guard.profile.id,
      eventId: parsed.data.eventId,
      albumId: parsed.data.albumId,
      totalFiles: parsed.data.totalFiles,
    });

    return NextResponse.json({ batch }, { status: 201 });
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/uploads/batches POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível criar o lote de upload." },
      { status: 500 },
    );
  }
}
