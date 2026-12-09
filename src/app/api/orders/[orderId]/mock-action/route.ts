import { NextResponse } from "next/server";
import { z } from "zod";
import { sha256Hex } from "@/lib/crypto";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { applyPaymentStateTransition } from "@/modules/payments";

const mockActionSchema = z.object({
  token: z.string().min(10),
  action: z.enum(["approve", "late_approve", "disputed_med", "refund"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  if (env.APP_ENV === "production" || env.PAYMENT_PROVIDER !== "mock") {
    return NextResponse.json(
      { error: "Ação mock disponível apenas em desenvolvimento local." },
      { status: 403 },
    );
  }

  const { orderId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = mockActionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      accessTokenHash: sha256Hex(parsed.data.token),
    },
    include: {
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  const payment = order?.payments[0];
  if (!order || !payment) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  if (parsed.data.action === "late_approve") {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "expired",
        expiresAt: new Date(Date.now() - 60_000),
      },
    });
  }

  const statusByAction = {
    approve: "approved",
    late_approve: "approved",
    disputed_med: "disputed_med",
    refund: "refunded",
  } as const;

  const result = await applyPaymentStateTransition({
    orderId: order.id,
    paymentId: payment.id,
    actorType: "system",
    snapshot: {
      providerPaymentId: payment.providerPaymentId,
      status: statusByAction[parsed.data.action],
      paidAt: new Date(),
      ...(parsed.data.action === "disputed_med"
        ? { disputeType: "pix_med", disputeStatus: "open" }
        : {}),
      rawPayload: { mockAction: parsed.data.action },
    },
  });

  return NextResponse.json(result);
}
