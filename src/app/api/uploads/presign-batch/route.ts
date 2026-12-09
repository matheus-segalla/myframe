import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  presignBatchSchema,
  presignUploadBatch,
  UploadError,
} from "@/modules/uploads";

export async function POST(request: Request) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await request.json();
    const parsed = presignBatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos para gerar URLs assinadas.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const items = await presignUploadBatch({
      photographerId: guard.profile.id,
      batchId: parsed.data.batchId,
      files: parsed.data.files,
    });

    return NextResponse.json({ items });
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/uploads/presign-batch POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível gerar URLs de upload." },
      { status: 500 },
    );
  }
}
