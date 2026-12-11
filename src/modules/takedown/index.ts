import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { z } from "zod";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getPublicPreviewUrl, getS3Client, isStorageConfigured } from "@/lib/storage";
import { removeIndexedFacesForPhoto } from "@/modules/face-recognition";
import { getPlatformSettings } from "@/modules/settings";

export const createRemovalRequestSchema = z.object({
  photoId: z.string().uuid("Selecione uma foto válida."),
  eventId: z.string().uuid(),
  requesterName: z.string().trim().min(2, "Informe seu nome").max(160),
  requesterEmail: z.string().trim().email("E-mail inválido").toLowerCase(),
  requesterPhone: z.string().trim().max(20).optional().nullable(),
  reason: z.enum([
    "image_rights",
    "minor_privacy",
    "offensive_content",
    "other",
  ]),
  details: z.string().trim().max(1000).optional().nullable(),
  isMinorRelated: z.boolean().default(false),
});

export class TakedownError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
  }
}

async function purgeCloudflareCacheUrls(urls: string[]): Promise<{
  purged: boolean;
  reason?: string;
}> {
  const zoneId = process.env.CLOUDFLARE_ZONE_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const validUrls = urls.filter((u) => /^https?:\/\//i.test(u));

  if (!zoneId || !apiToken || validUrls.length === 0) {
    return {
      purged: false,
      reason: "Cloudflare Cache Purge não configurada em ambiente local.",
    };
  }

  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ files: validUrls }),
      },
    );

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        purged: false,
        reason: `Cloudflare retornou ${res.status}: ${text.slice(0, 150)}`,
      };
    }

    return { purged: true };
  } catch (err) {
    return {
      purged: false,
      reason: err instanceof Error ? err.message : "Erro ao chamar Cloudflare API",
    };
  }
}

export async function createRemovalRequest(params: {
  input: z.infer<typeof createRemovalRequestSchema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { input, ipAddress, userAgent } = params;

  const photo = await prisma.photo.findFirst({
    where: {
      id: input.photoId,
      eventId: input.eventId,
      deletedAt: null,
    },
    select: { id: true, eventId: true },
  });

  if (!photo) {
    throw new TakedownError(
      "Foto não encontrada ou já removida deste evento.",
      404,
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const reqRecord = await tx.removalRequest.create({
      data: {
        photoId: photo.id,
        eventId: photo.eventId,
        requesterName: input.requesterName,
        requesterEmail: input.requesterEmail,
        requesterPhone: input.requesterPhone || null,
        reason: input.reason,
        details: input.details || null,
        isMinorRelated:
          input.isMinorRelated || input.reason === "minor_privacy",
        status: "open",
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "buyer",
        action: "takedown.requested",
        entityType: "removal_request",
        entityId: reqRecord.id,
        ipAddress,
        userAgent,
        metadataJson: {
          photoId: photo.id,
          eventId: photo.eventId,
          reason: input.reason,
          isMinorRelated: reqRecord.isMinorRelated,
        },
      },
    });

    return reqRecord;
  });

  return created;
}

export async function listAdminRemovalRequests() {
  const rows = await prisma.removalRequest.findMany({
    orderBy: [{ isMinorRelated: "desc" }, { createdAt: "asc" }],
    take: 100,
    include: {
      event: { select: { id: true, title: true, slug: true } },
      photo: {
        select: {
          id: true,
          thumbKey: true,
          previewKey: true,
          originalFilename: true,
          status: true,
        },
      },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    photoId: r.photoId,
    eventId: r.eventId,
    eventTitle: r.event.title,
    eventSlug: r.event.slug,
    requesterName: r.requesterName,
    requesterEmail: r.requesterEmail,
    requesterPhone: r.requesterPhone,
    reason: r.reason,
    details: r.details,
    isMinorRelated: r.isMinorRelated,
    status: r.status,
    cdnPurgedAt: r.cdnPurgedAt?.toISOString() ?? null,
    resolvedAt: r.resolvedAt?.toISOString() ?? null,
    resolutionNotes: r.resolutionNotes,
    createdAt: r.createdAt.toISOString(),
    thumbUrl: getPublicPreviewUrl(r.photo.thumbKey),
    photoStatus: r.photo.status,
    originalFilename: r.photo.originalFilename,
  }));
}

export async function resolveRemovalRequest(params: {
  requestId: string;
  adminUserId: string;
  action: "remove" | "reject";
  resolutionNotes?: string;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const { requestId, adminUserId, action, resolutionNotes, ipAddress, userAgent } =
    params;

  const existing = await prisma.removalRequest.findUnique({
    where: { id: requestId },
    include: {
      photo: {
        select: {
          id: true,
          thumbKey: true,
          previewKey: true,
          originalKey: true,
        },
      },
    },
  });

  if (!existing) {
    throw new TakedownError("Solicitação de remoção não encontrada.", 404);
  }

  const now = new Date();

  if (action === "reject") {
    const updated = await prisma.$transaction(async (tx) => {
      const reqRecord = await tx.removalRequest.update({
        where: { id: requestId },
        data: {
          status: "rejected",
          resolvedBy: adminUserId,
          resolvedAt: now,
          resolutionNotes: resolutionNotes || "Solicitação indeferida pelo admin.",
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: adminUserId,
          actorType: "admin",
          action: "takedown.rejected",
          entityType: "removal_request",
          entityId: requestId,
          ipAddress,
          userAgent,
          metadataJson: { photoId: existing.photoId },
        },
      });

      return reqRecord;
    });

    return { status: updated.status, cdnPurged: false };
  }

  // action === "remove"
  const settings = await getPlatformSettings();
  const shouldRevokeGrants =
    existing.isMinorRelated ||
    settings.takedown_sold_original_policy === "revoke_and_purge";

  // Remover prévias públicas do R2 se configurado e não for demo local
  if (isStorageConfigured()) {
    const client = getS3Client();
    const previewKeys = [existing.photo.thumbKey, existing.photo.previewKey].filter(
      (k): k is string => Boolean(k && !k.startsWith("demo/")),
    );

    for (const key of previewKeys) {
      await client
        .send(
          new DeleteObjectCommand({
            Bucket: env.S3_BUCKET_PREVIEWS,
            Key: key,
          }),
        )
        .catch((err) => {
          console.error(`[takedown] Erro ao remover prévia ${key} do R2:`, err);
        });
    }
  }

  const cdnUrls = [
    getPublicPreviewUrl(existing.photo.thumbKey),
    getPublicPreviewUrl(existing.photo.previewKey),
  ].filter((u): u is string => Boolean(u));

  const purgeResult = await purgeCloudflareCacheUrls(cdnUrls);

  await removeIndexedFacesForPhoto(existing.photoId).catch((err) => {
    console.error("[takedown] Erro ao remover faces indexadas:", err);
  });

  await prisma.$transaction(async (tx) => {
    await tx.photo.update({
      where: { id: existing.photoId },
      data: {
        status: "removed",
        deletedAt: now,
      },
    });

    if (shouldRevokeGrants) {
      await tx.downloadGrant.updateMany({
        where: {
          photoId: existing.photoId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });
    }

    await tx.removalRequest.update({
      where: { id: requestId },
      data: {
        status: "removed",
        cdnPurgedAt: purgeResult.purged ? now : null,
        resolvedBy: adminUserId,
        resolvedAt: now,
        resolutionNotes:
          resolutionNotes ||
          (purgeResult.purged
            ? "Foto removida e cache CDN purgado."
            : `Foto removida (${purgeResult.reason ?? "sem CDN"}).`),
      },
    });

    await tx.auditLog.create({
      data: {
        actorUserId: adminUserId,
        actorType: "admin",
        action: "takedown.removed",
        entityType: "removal_request",
        entityId: requestId,
        ipAddress,
        userAgent,
        metadataJson: {
          photoId: existing.photoId,
          isMinorRelated: existing.isMinorRelated,
          grantsRevoked: shouldRevokeGrants,
          cdnPurged: purgeResult.purged,
        },
      },
    });
  });

  return {
    status: "removed",
    cdnPurged: purgeResult.purged,
    purgeNote: purgeResult.reason,
  };
}
