import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/modules/auth";

const updateStatusSchema = z.object({
  status: z.enum(["pending_approval", "active", "suspended"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const existing = await prisma.photographerProfile.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Fotógrafo não encontrado" }, { status: 404 });
  }

  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    null;
  const userAgent = request.headers.get("user-agent") || null;

  const updated = await prisma.$transaction(async (tx) => {
    const profile = await tx.photographerProfile.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    await tx.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorType: "admin",
        action: `photographer.status_${parsed.data.status}`,
        entityType: "photographer_profile",
        entityId: profile.id,
        ipAddress,
        userAgent,
        metadataJson: {
          previousStatus: existing.status,
          nextStatus: parsed.data.status,
        },
      },
    });

    return profile;
  });

  return NextResponse.json({ photographer: updated });
}
