import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireActiveApiPhotographer } from "@/modules/auth";

export async function POST() {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  await prisma.photographerProfile.update({
    where: { id: guard.profile.id },
    data: {
      mpUserId: null,
      mpAccessTokenEnc: null,
      mpRefreshTokenEnc: null,
      mpTokenExpiresAt: null,
    },
  });

  return NextResponse.json({ ok: true });
}
