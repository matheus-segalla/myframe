import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  applyPaymentStateTransition,
  ensureValidSellerAccessToken,
  getPaymentProviderByName,
} from "@/modules/payments";

export async function POST(request: Request) {
  const rawBody = await request.json().catch(() => null);
  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }

  const payload = rawBody as {
    id?: string | number;
    type?: string;
    action?: string;
    data?: { id?: string | number };
  };

  const dataId = payload.data?.id ? String(payload.data.id) : "";
  const eventId = payload.id
    ? String(payload.id)
    : `${payload.type || "unknown"}:${dataId}:${payload.action || ""}`;
  const eventType = payload.type || payload.action || "payment";

  const provider = getPaymentProviderByName("mercado_pago");
  const signatureOk = provider.verifyWebhookSignature({
    xSignature: request.headers.get("x-signature"),
    xRequestId: request.headers.get("x-request-id"),
    dataId,
  });

  if (!signatureOk) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  // Idempotência via UNIQUE (provider, provider_event_id)
  const existingEvent = await prisma.webhookEvent.findUnique({
    where: {
      provider_providerEventId: {
        provider: "mercado_pago",
        providerEventId: eventId,
      },
    },
  });

  if (existingEvent && existingEvent.status === "processed") {
    return NextResponse.json({ ok: true, idempotent: true });
  }

  const webhookRecord =
    existingEvent ??
    (await prisma.webhookEvent.create({
      data: {
        provider: "mercado_pago",
        providerEventId: eventId,
        eventType,
        payload: rawBody as object,
        status: "received",
      },
    }));

  if (!dataId || eventType !== "payment") {
    await prisma.webhookEvent.update({
      where: { id: webhookRecord.id },
      data: { status: "ignored", processedAt: new Date() },
    });
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const payment = await prisma.payment.findUnique({
      where: { providerPaymentId: dataId },
      include: { order: { select: { id: true, photographerId: true } } },
    });

    if (!payment) {
      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: "ignored", processedAt: new Date() },
      });
      return NextResponse.json({ ok: true, ignored: true });
    }

    const sellerToken = await ensureValidSellerAccessToken(
      payment.order.photographerId,
    );
    const snapshot = await provider.getPaymentStatus(dataId, sellerToken);

    await applyPaymentStateTransition({
      orderId: payment.order.id,
      paymentId: payment.id,
      snapshot,
      actorType: "webhook",
    });

    await prisma.webhookEvent.update({
      where: { id: webhookRecord.id },
      data: { status: "processed", processedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    await prisma.webhookEvent.update({
      where: { id: webhookRecord.id },
      data: {
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Erro interno",
      },
    });
    return NextResponse.json(
      { error: "Erro ao processar webhook" },
      { status: 500 },
    );
  }
}
