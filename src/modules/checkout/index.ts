import { randomBytes } from "node:crypto";
import { z } from "zod";
import { sha256Hex } from "@/lib/crypto";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getPublicPreviewUrl } from "@/lib/storage";
import {
  applyPaymentStateTransition,
  ensureValidSellerAccessToken,
  getActivePaymentProvider,
  getPaymentProviderByName,
} from "@/modules/payments";
import { verifyOrderMagicToken } from "@/modules/downloads";
import { getPlatformSettings } from "@/modules/settings";

const PIX_EXPIRY_MINUTES = 30;
const FALLBACK_POLL_AFTER_MS = 15_000;

export function isValidCpf(rawCpf: string): boolean {
  const digits = rawCpf.replace(/\D/g, "");
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * (11 - i);
  }
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(digits[10]);
}

export const createGuestOrderSchema = z.object({
  eventId: z.string().uuid(),
  photoIds: z.array(z.string().uuid()).min(1, "Selecione ao menos 1 foto").max(100),
  buyerName: z.string().trim().min(2, "Informe seu nome completo").max(160),
  buyerEmail: z.string().trim().email("E-mail inválido").toLowerCase(),
  buyerCpf: z
    .string()
    .trim()
    .refine((v) => isValidCpf(v), "CPF inválido"),
  buyerPhone: z.string().trim().max(20).optional().nullable(),
  acceptedTerms: z.literal(true, {
    error: "É obrigatório aceitar os termos da compra.",
  }),
});

export class CheckoutError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
  }
}

export async function createGuestPixOrder(params: {
  input: z.infer<typeof createGuestOrderSchema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { input, ipAddress, userAgent } = params;
  const uniquePhotoIds = Array.from(new Set(input.photoIds));

  const event = await prisma.event.findFirst({
    where: {
      id: input.eventId,
      status: "published",
      deletedAt: null,
    },
    include: {
      photographer: {
        select: {
          id: true,
          status: true,
          commissionRateBps: true,
          mpUserId: true,
        },
      },
    },
  });

  if (!event || event.photographer.status !== "active") {
    throw new CheckoutError("Evento indisponível para compra.", 404);
  }

  const photos = await prisma.photo.findMany({
    where: {
      id: { in: uniquePhotoIds },
      eventId: event.id,
      photographerId: event.photographerId,
      status: "ready",
      deletedAt: null,
    },
    select: {
      id: true,
      priceCents: true,
    },
  });

  if (photos.length !== uniquePhotoIds.length) {
    throw new CheckoutError(
      "Uma ou mais fotos selecionadas não pertencem a este evento ou não estão mais disponíveis.",
      400,
    );
  }

  const subtotalCents = photos.reduce(
    (sum, p) => sum + (p.priceCents ?? event.defaultPhotoPriceCents),
    0,
  );
  const discountCents = 0;
  const totalCents = Math.max(0, subtotalCents - discountCents);

  // Modelo aprovado: 10% (ou 0% piloto) + taxa gateway paga pelo fotógrafo
  const appliedCommissionBps = event.photographer.commissionRateBps;
  const platformFeeCents = Math.round((totalCents * appliedCommissionBps) / 10_000);
  const photographerNetCents = Math.max(0, totalCents - platformFeeCents);

  const settings = await getPlatformSettings();
  const termsVersion = settings.active_terms_versions.buyer_checkout_terms;
  const termsHash = sha256Hex(`buyer_checkout_terms:${termsVersion}`);

  const rawAccessToken = randomBytes(32).toString("hex");
  const accessTokenHash = sha256Hex(rawAccessToken);
  const orderCode = `MF-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const expiresAt = new Date(Date.now() + PIX_EXPIRY_MINUTES * 60 * 1000);
  const cleanCpf = input.buyerCpf.replace(/\D/g, "");

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderCode,
        photographerId: event.photographerId,
        eventId: event.id,
        buyerName: input.buyerName,
        buyerEmail: input.buyerEmail,
        buyerPhone: input.buyerPhone || null,
        buyerDocumentHash: sha256Hex(cleanCpf),
        feeModel: "platform_plus_gateway",
        appliedCommissionBps,
        subtotalCents,
        discountCents,
        platformFeeCents,
        gatewayFeeCents: 0,
        photographerNetCents,
        totalCents,
        status: "pending",
        accessTokenHash,
        expiresAt,
        items: {
          create: photos.map((p) => ({
            photoId: p.id,
            unitPriceCents: p.priceCents ?? event.defaultPhotoPriceCents,
          })),
        },
      },
    });

    await tx.consentRecord.create({
      data: {
        subjectEmail: input.buyerEmail,
        consentType: "buyer_checkout_terms",
        documentVersion: termsVersion,
        documentHash: termsHash,
        referenceEntityType: "order",
        referenceEntityId: created.id,
        ipAddress,
        userAgent,
      },
    });

    return created;
  });

  const provider = getActivePaymentProvider();
  const sellerToken =
    provider.name === "mercado_pago"
      ? await ensureValidSellerAccessToken(event.photographerId)
      : null;

  try {
    const pix = await provider.createPixPayment({
      orderId: order.id,
      orderCode: order.orderCode,
      description: `MyFrame — ${photos.length} foto(s) de ${event.title}`,
      totalCents: order.totalCents,
      platformFeeCents: order.platformFeeCents,
      expiresAt: order.expiresAt,
      buyerName: input.buyerName,
      buyerEmail: input.buyerEmail,
      buyerCpf: cleanCpf,
      sellerAccessToken: sellerToken,
      notificationUrl:
        provider.name === "mercado_pago"
          ? `${env.NEXT_PUBLIC_APP_URL}/api/webhooks/mercadopago`
          : undefined,
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: pix.provider,
        providerPaymentId: pix.providerPaymentId,
        method: "pix",
        amountCents: order.totalCents,
        status: pix.status,
        pixQrCode: pix.pixQrCode,
        rawPayload: pix.rawPayload as object,
      },
    });

    return {
      orderId: order.id,
      orderCode: order.orderCode,
      accessToken: rawAccessToken,
      status: order.status,
      provider: pix.provider,
      totalCents: order.totalCents,
      expiresAt: order.expiresAt.toISOString(),
      pixQrCode: pix.pixQrCode,
      pixQrCodeBase64: pix.pixQrCodeBase64 ?? null,
    };
  } catch (err) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "cancelled" },
    });
    throw new CheckoutError(
      err instanceof Error ? err.message : "Falha ao gerar cobrança Pix.",
      502,
    );
  }
}

export async function getOrderStatusWithFallback(params: {
  orderId: string;
  accessToken: string;
}) {
  const tokenHash = sha256Hex(params.accessToken);
  const isMagicToken = verifyOrderMagicToken(params.orderId, params.accessToken);

  const order = await prisma.order.findFirst({
    where: isMagicToken
      ? { id: params.orderId }
      : {
          id: params.orderId,
          accessTokenHash: tokenHash,
        },
    include: {
      event: { select: { title: true, slug: true } },
      photographer: { select: { displayName: true } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      items: {
        include: {
          photo: {
            select: {
              id: true,
              thumbKey: true,
              originalFilename: true,
            },
          },
          downloadGrant: {
            select: {
              id: true,
              downloadCount: true,
              maxDownloads: true,
              expiresAt: true,
              revokedAt: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    throw new CheckoutError("Pedido não encontrado ou token inválido.", 404);
  }

  let latestPayment = order.payments[0];
  let currentStatus = order.status;

  // Fallback ativo: após 15s em pending, consulta gateway (quando não mock)
  if (
    currentStatus === "pending" &&
    latestPayment &&
    latestPayment.provider !== "mock" &&
    Date.now() - order.createdAt.getTime() >= FALLBACK_POLL_AFTER_MS
  ) {
    try {
      const provider = getPaymentProviderByName(latestPayment.provider);
      const sellerToken = await ensureValidSellerAccessToken(
        order.photographerId,
      );
      const snapshot = await provider.getPaymentStatus(
        latestPayment.providerPaymentId,
        sellerToken,
      );
      if (snapshot.status !== "pending") {
        const res = await applyPaymentStateTransition({
          orderId: order.id,
          paymentId: latestPayment.id,
          snapshot,
          actorType: "system",
        });
        currentStatus = res.orderStatus;
        const refreshedPayment = await prisma.payment.findUnique({
          where: { id: latestPayment.id },
        });
        if (refreshedPayment) latestPayment = refreshedPayment;
      }
    } catch (err) {
      console.error("[checkout/fallback] Erro na consulta ativa MP:", err);
    }
  }

  // Expiração automática local se passou do prazo e ainda está pending
  if (
    currentStatus === "pending" &&
    Date.now() > order.expiresAt.getTime()
  ) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "expired" },
    });
    currentStatus = "expired";
  }

  const isPaid = currentStatus === "paid" || currentStatus === "late_approved";

  return {
    orderId: order.id,
    orderCode: order.orderCode,
    status: currentStatus,
    totalCents: order.totalCents,
    expiresAt: order.expiresAt.toISOString(),
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    eventTitle: order.event.title,
    eventSlug: order.event.slug,
    photographerName: order.photographer.displayName,
    provider: latestPayment?.provider ?? env.PAYMENT_PROVIDER,
    pixQrCode: isPaid ? null : (latestPayment?.pixQrCode ?? null),
    items: order.items.map((item) => ({
      orderItemId: item.id,
      photoId: item.photoId,
      unitPriceCents: item.unitPriceCents,
      thumbUrl: getPublicPreviewUrl(item.photo.thumbKey),
      filename: item.photo.originalFilename,
      grantReady: Boolean(item.downloadGrant && !item.downloadGrant.revokedAt),
      grantRevoked: Boolean(item.downloadGrant?.revokedAt),
      downloadCount: item.downloadGrant?.downloadCount ?? 0,
      maxDownloads: item.downloadGrant?.maxDownloads ?? 10,
      grantExpiresAt: item.downloadGrant?.expiresAt.toISOString() ?? null,
    })),
  };
}
