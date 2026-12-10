import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/modules/auth";

const statusSchema = z.object({
  status: z.enum(["published", "archived", "draft"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = statusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Status inválido." }, { status: 400 });
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const ev = await tx.event.update({
      where: { id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.status === "published" ? { publishedAt: now } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorType: "admin",
        action: `event.status_${parsed.data.status}`,
        entityType: "event",
        entityId: id,
        metadataJson: { title: ev.title, status: parsed.data.status },
      },
    });

    return ev;
  });

  return NextResponse.json({ id: updated.id, status: updated.status });
}
