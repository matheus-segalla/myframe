import { randomBytes } from "node:crypto";
import { sha256Hex } from "@/lib/crypto";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import type { GatewayPaymentSnapshot } from "@/modules/payments/provider";
import { createOrderMagicToken } from "@/modules/downloads";
import { getPlatformSettings } from "@/modules/settings";

export async function applyPaymentStateTransition(params: {
  orderId: string;
  paymentId: string;
  snapshot: GatewayPaymentSnapshot;
  actorType: "webhook" | "system" | "admin";
}): Promise<{ orderStatus: string; grantCreated: boolean }> {
  const { orderId, paymentId, snapshot, actorType } = params;
  const settings = await getPlatformSettings();

  const existingOrder = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      event: { select: { title: true, expiresAt: true } },
    },
  });

  if (!existingOrder) {
    throw new Error(`Pedido ${orderId} não encontrado na liquidação.`);
  }

  // 1. APROVAÇÃO (normal ou tardia pós-expiração)
  if (snapshot.status === "approved") {
    if (
      existingOrder.status === "paid" ||
      existingOrder.status === "late_approved"
    ) {
      return { orderStatus: existingOrder.status, grantCreated: false };
    }

    const now = new Date();
    const isExpiredOrder =
      existingOrder.status === "expired" ||
      now.getTime() > existingOrder.expiresAt.getTime();
    const targetOrderStatus = isExpiredOrder ? "late_approved" : "paid";
    const targetPaymentStatus = isExpiredOrder ? "late_approved" : "approved";

    const grantExpiresAt = new Date(
      now.getTime() +
        settings.download_grant_expiry_days * 24 * 60 * 60 * 1000,
    );
    const soldRetentionUntil = new Date(
      Math.max(
        existingOrder.event.expiresAt.getTime(),
        now.getTime() +
          settings.sold_retention_grace_days * 24 * 60 * 60 * 1000,
      ),
    );

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: targetPaymentStatus,
          paidAt: snapshot.paidAt ?? now,
          rawPayload: snapshot.rawPayload as object,
        },
      });

      await tx.order.update({
        where: { id: existingOrder.id },
        data: {
          status: targetOrderStatus,
          paidAt: snapshot.paidAt ?? now,
          ...(typeof snapshot.gatewayFeeCents === "number"
            ? { gatewayFeeCents: snapshot.gatewayFeeCents }
            : {}),
        },
      });

      // Criar DownloadGrant para cada item (idempotente via orderItemId unique)
      for (const item of existingOrder.items) {
        const existingGrant = await tx.downloadGrant.findUnique({
          where: { orderItemId: item.id },
        });
        if (!existingGrant) {
          const rawGrantToken = randomBytes(32).toString("hex");
          await tx.downloadGrant.create({
            data: {
              orderId: existingOrder.id,
              orderItemId: item.id,
              photoId: item.photoId,
              tokenHash: sha256Hex(rawGrantToken),
              maxDownloads: settings.download_max_attempts,
              expiresAt: grantExpiresAt,
            },
          });
        }
      }

      // Estender retenção das fotos vendidas
      await tx.photo.updateMany({
        where: {
          id: { in: existingOrder.items.map((i) => i.photoId) },
          OR: [
            { storageExpiresAt: null },
            { storageExpiresAt: { lt: soldRetentionUntil } },
          ],
        },
        data: {
          storageExpiresAt: soldRetentionUntil,
        },
      });

      await tx.auditLog.create({
        data: {
          actorType,
          action: isExpiredOrder
            ? "order.marked_late_approved"
            : "order.marked_paid",
          entityType: "order",
          entityId: existingOrder.id,
          metadataJson: {
            orderCode: existingOrder.orderCode,
            providerPaymentId: snapshot.providerPaymentId,
            itemsCount: existingOrder.items.length,
          },
        },
      });
    });

    // Enviar e-mail de confirmação (link mágico para página do pedido e downloads)
    const magicToken = createOrderMagicToken(
      existingOrder.id,
      existingOrder.buyerEmail,
      settings.download_grant_expiry_days,
    );
    const orderUrl = `${env.NEXT_PUBLIC_APP_URL}/pedido/${existingOrder.id}?token=${encodeURIComponent(magicToken)}`;
    await sendEmail({
      to: existingOrder.buyerEmail,
      subject: `Pagamento confirmado — Pedido ${existingOrder.orderCode} | MyFrame`,
      html: `
        <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a;">
          <h2>Pagamento confirmado!</h2>
          <p>Olá, ${existingOrder.buyerName}.</p>
          <p>Seu pedido <strong>${existingOrder.orderCode}</strong> (${existingOrder.event.title}) foi confirmado.</p>
          <p>Acesse suas fotos em alta resolução pelo link abaixo (válido por ${settings.download_grant_expiry_days} dias, até ${settings.download_max_attempts} downloads por foto):</p>
          <p><a href="${orderUrl}">${orderUrl}</a></p>
        </div>
      `,
      text: `Pagamento confirmado para o pedido ${existingOrder.orderCode} (${existingOrder.event.title}). Acesse seus downloads: ${orderUrl}`,
    }).catch((err) => {
      console.error("[settlement] Aviso ao enviar e-mail de confirmação:", err);
    });

    return { orderStatus: targetOrderStatus, grantCreated: true };
  }

  // 2. DISPUTA MED / REEMBOLSO / CHARGEBACK -> REVOGAÇÃO IMEDIATA DE DOWNLOADS
  if (
    snapshot.status === "disputed_med" ||
    snapshot.status === "refunded" ||
    snapshot.status === "charged_back"
  ) {
    const now = new Date();
    const targetOrderStatus =
      snapshot.status === "disputed_med"
        ? "disputed_med"
        : snapshot.status === "charged_back"
          ? "disputed"
          : "refunded";

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: snapshot.status,
          disputeType:
            snapshot.disputeType ??
            (snapshot.status === "disputed_med" ? "pix_med" : "card_chargeback"),
          disputeStatus: snapshot.disputeStatus ?? "open",
          ...(snapshot.status === "refunded"
            ? {
                refundedAt: snapshot.refundedAt ?? now,
                refundAmountCents:
                  snapshot.refundAmountCents ?? existingOrder.totalCents,
              }
            : {}),
          rawPayload: snapshot.rawPayload as object,
        },
      });

      await tx.order.update({
        where: { id: existingOrder.id },
        data: { status: targetOrderStatus },
      });

      await tx.downloadGrant.updateMany({
        where: {
          orderId: existingOrder.id,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      await tx.auditLog.create({
        data: {
          actorType,
          action:
            snapshot.status === "disputed_med"
              ? "payment.disputed_med"
              : "payment.refunded_or_disputed",
          entityType: "order",
          entityId: existingOrder.id,
          metadataJson: {
            orderCode: existingOrder.orderCode,
            paymentStatus: snapshot.status,
          },
        },
      });
    });

    return { orderStatus: targetOrderStatus, grantCreated: false };
  }

  // 3. REJEITADO / CANCELADO
  if (snapshot.status === "rejected" || snapshot.status === "cancelled") {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: snapshot.status,
          rawPayload: snapshot.rawPayload as object,
        },
      });

      if (existingOrder.status === "pending") {
        await tx.order.update({
          where: { id: existingOrder.id },
          data: { status: "cancelled" },
        });
      }
    });
  }

  return { orderStatus: existingOrder.status, grantCreated: false };
}
