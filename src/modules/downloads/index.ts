import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { sha256Hex, signHmacToken, verifyHmacToken } from "@/lib/crypto";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { getS3Client, isStorageConfigured } from "@/lib/storage";

const DOWNLOAD_URL_TTL_SECONDS = 600; // 10 minutos

export class DownloadError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
  }
}

export function createOrderMagicToken(
  orderId: string,
  buyerEmail: string,
  ttlDays = 30,
): string {
  return signHmacToken(
    {
      kind: "order_magic",
      orderId,
      buyerEmail: buyerEmail.toLowerCase(),
    },
    ttlDays * 24 * 60 * 60,
  );
}

export function verifyOrderMagicToken(orderId: string, token: string): boolean {
  const payload = verifyHmacToken<{
    kind?: string;
    orderId?: string;
    buyerEmail?: string;
  }>(token);
  return Boolean(
    payload && payload.kind === "order_magic" && payload.orderId === orderId,
  );
}

export function createLocalDemoDownloadToken(
  key: string,
  filename: string,
): string {
  return signHmacToken(
    {
      kind: "local_demo_download",
      key,
      filename,
    },
    DOWNLOAD_URL_TTL_SECONDS,
  );
}

export function verifyLocalDemoDownloadToken(
  token: string,
): { key: string; filename: string } | null {
  const payload = verifyHmacToken<{
    kind?: string;
    key?: string;
    filename?: string;
  }>(token);
  if (
    !payload ||
    payload.kind !== "local_demo_download" ||
    !payload.key ||
    !payload.filename
  ) {
    return null;
  }
  return { key: payload.key, filename: payload.filename };
}

function sanitizeDownloadFilename(name: string): string {
  const cleaned = name.replace(/["\\\r\n/]/g, "_").trim();
  return cleaned || "foto-myframe.jpg";
}

export async function issueDownloadUrlForOrderItem(params: {
  orderId: string;
  orderItemId: string;
  accessToken: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { orderId, orderItemId, accessToken, ipAddress, userAgent } = params;

  const item = await prisma.orderItem.findFirst({
    where: {
      id: orderItemId,
      orderId,
    },
    include: {
      order: {
        select: {
          id: true,
          orderCode: true,
          status: true,
          accessTokenHash: true,
        },
      },
      photo: {
        select: {
          id: true,
          originalKey: true,
          originalFilename: true,
          purgedFromStorageAt: true,
        },
      },
      downloadGrant: true,
    },
  });

  if (!item) {
    throw new DownloadError("Item do pedido não encontrado.", 404);
  }

  const tokenHash = sha256Hex(accessToken);
  const isAuthorized =
    item.order.accessTokenHash === tokenHash ||
    verifyOrderMagicToken(orderId, accessToken);

  if (!isAuthorized) {
    throw new DownloadError("Token de acesso ao pedido inválido.", 403);
  }

  if (
    item.order.status !== "paid" &&
    item.order.status !== "late_approved"
  ) {
    throw new DownloadError(
      "O pagamento deste pedido ainda não foi confirmado ou foi contestado.",
      403,
    );
  }

  const grant = item.downloadGrant;
  if (!grant) {
    throw new DownloadError(
      "Permissão de download ainda não foi emitida para este item.",
      404,
    );
  }

  if (grant.revokedAt) {
    throw new DownloadError(
      "Este link de download foi revogado devido a contestação/estorno ou remoção.",
      403,
    );
  }

  const now = new Date();
  if (now.getTime() > grant.expiresAt.getTime()) {
    throw new DownloadError(
      "O prazo de validade deste link de download expirou.",
      410,
    );
  }

  if (grant.downloadCount >= grant.maxDownloads) {
    throw new DownloadError(
      `Limite de ${grant.maxDownloads} downloads atingido para esta foto.`,
      429,
    );
  }

  if (item.photo.purgedFromStorageAt) {
    throw new DownloadError(
      "O arquivo original já foi expurgado após o prazo de retenção.",
      410,
    );
  }

  const safeFilename = sanitizeDownloadFilename(item.photo.originalFilename);
  let downloadUrl: string;

  if (item.photo.originalKey.startsWith("demo/")) {
    const localToken = createLocalDemoDownloadToken(
      item.photo.originalKey,
      safeFilename,
    );
    downloadUrl = `/api/downloads/local?token=${encodeURIComponent(localToken)}`;
  } else {
    if (!isStorageConfigured()) {
      throw new DownloadError(
        "Object Storage não configurado para download de originais reais.",
        503,
      );
    }
    const client = getS3Client();
    const command = new GetObjectCommand({
      Bucket: env.S3_BUCKET_ORIGINALS,
      Key: item.photo.originalKey,
      ResponseContentDisposition: `attachment; filename="${safeFilename}"`,
    });
    downloadUrl = await getSignedUrl(client, command, {
      expiresIn: DOWNLOAD_URL_TTL_SECONDS,
    });
  }

  const updatedGrant = await prisma.$transaction(async (tx) => {
    const updated = await tx.downloadGrant.update({
      where: { id: grant.id },
      data: {
        downloadCount: { increment: 1 },
        lastDownloadedAt: now,
        lastDownloadIp: ipAddress,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "buyer",
        action: "download.issued",
        entityType: "download_grant",
        entityId: grant.id,
        ipAddress,
        userAgent,
        metadataJson: {
          orderId,
          orderCode: item.order.orderCode,
          orderItemId,
          photoId: item.photo.id,
          downloadCount: updated.downloadCount,
          maxDownloads: updated.maxDownloads,
        },
      },
    });

    return updated;
  });

  return {
    downloadUrl,
    filename: safeFilename,
    downloadCount: updatedGrant.downloadCount,
    maxDownloads: updatedGrant.maxDownloads,
  };
}

export async function resendBuyerOrderLinks(buyerEmail: string): Promise<number> {
  const normalized = buyerEmail.trim().toLowerCase();
  const orders = await prisma.order.findMany({
    where: {
      buyerEmail: normalized,
      status: { in: ["paid", "late_approved", "pending"] },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      event: { select: { title: true } },
    },
  });

  if (orders.length === 0) {
    return 0;
  }

  const linesHtml = orders
    .map((o) => {
      const token = createOrderMagicToken(o.id, o.buyerEmail);
      const url = `${env.NEXT_PUBLIC_APP_URL}/pedido/${o.id}?token=${encodeURIComponent(token)}`;
      const statusLabel =
        o.status === "paid" || o.status === "late_approved"
          ? "Pago — pronto para download"
          : "Aguardando pagamento";
      return `
        <li style="margin-bottom: 12px;">
          <strong>${o.orderCode}</strong> — ${o.event.title} (${statusLabel})<br />
          <a href="${url}">${url}</a>
        </li>
      `;
    })
    .join("");

  const linesText = orders
    .map((o) => {
      const token = createOrderMagicToken(o.id, o.buyerEmail);
      const url = `${env.NEXT_PUBLIC_APP_URL}/pedido/${o.id}?token=${encodeURIComponent(token)}`;
      return `- ${o.orderCode} (${o.event.title}): ${url}`;
    })
    .join("\n");

  await sendEmail({
    to: normalized,
    subject: "Seus links de pedidos e downloads | MyFrame",
    html: `
      <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a;">
        <h2>Seus pedidos no MyFrame</h2>
        <p>Conforme solicitado, aqui estão os links diretos para acompanhar ou baixar as fotos dos seus pedidos recentes:</p>
        <ul>${linesHtml}</ul>
        <p style="font-size: 12px; color: #64748b;">Os links são pessoais e válidos por 30 dias.</p>
      </div>
    `,
    text: `Seus pedidos no MyFrame:\n\n${linesText}`,
  });

  return orders.length;
}
