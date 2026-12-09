import { NextResponse } from "next/server";
import { requireActiveApiPhotographer } from "@/modules/auth";
import {
  checkDuplicateHashes,
  checkHashesSchema,
  UploadError,
} from "@/modules/uploads";

export async function POST(request: Request) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await request.json();
    const parsed = checkHashesSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload inválido para checagem de hashes." },
        { status: 400 },
      );
    }

    const result = await checkDuplicateHashes({
      photographerId: guard.profile.id,
      eventId: parsed.data.eventId,
      files: parsed.data.files,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/uploads/check-hashes POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível verificar duplicidades." },
      { status: 500 },
    );
  }
}
