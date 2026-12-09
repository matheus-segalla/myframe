import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import { retryFailedBatchPhotos, UploadError } from "@/modules/uploads";

export async function POST(
  _request: Request,
  context: { params: Promise<{ batchId: string }> },
) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const { batchId } = await context.params;
    const result = await retryFailedBatchPhotos({
      photographerId: guard.profile.id,
      batchId,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/uploads/batches/[batchId]/retry-failed POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível reprocessar as fotos com falha." },
      { status: 500 },
    );
  }
}
