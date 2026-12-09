import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  completeBatchSchema,
  completeUploadBatch,
  UploadError,
} from "@/modules/uploads";

export async function POST(request: Request) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await request.json();
    const parsed = completeBatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload inválido para conclusão do lote." },
        { status: 400 },
      );
    }

    const result = await completeUploadBatch({
      photographerId: guard.profile.id,
      batchId: parsed.data.batchId,
      items: parsed.data.items,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/uploads/complete-batch POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível concluir o lote." },
      { status: 500 },
    );
  }
}
