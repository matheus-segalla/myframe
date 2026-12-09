import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  abortMultipartSchema,
  abortMultipartUpload,
  UploadError,
} from "@/modules/uploads";

export async function POST(request: Request) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await request.json();
    const parsed = abortMultipartSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para abortar multipart." },
        { status: 400 },
      );
    }

    await abortMultipartUpload({
      photographerId: guard.profile.id,
      photoId: parsed.data.photoId,
      uploadId: parsed.data.uploadId,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/uploads/abort-multipart POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível abortar o upload multipart." },
      { status: 500 },
    );
  }
}
