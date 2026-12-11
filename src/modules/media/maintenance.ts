import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getS3Client, isStorageConfigured } from "@/lib/storage";
import { removeIndexedFacesForPhoto } from "@/modules/face-recognition";

async function safeDeleteObject(bucket: string, key: string | null | undefined) {
  if (!key || key.startsWith("demo/") || !isStorageConfigured()) {
    return;
  }
  try {
    const client = getS3Client();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch (err) {
    console.error(`[maintenance] Erro ao deletar ${bucket}/${key}:`, err);
  }
}

export async function cleanupOrphanPhotos(): Promise<number> {
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const now = new Date();

  const orphans = await prisma.photo.findMany({
    where: {
      status: { in: ["pending_upload", "failed"] },
      createdAt: { lt: cutoff },
      deletedAt: null,
    },
    take: 200,
    select: {
      id: true,
      originalKey: true,
      thumbKey: true,
      previewKey: true,
    },
  });

  if (orphans.length === 0) {
    return 0;
  }

  for (const photo of orphans) {
    await safeDeleteObject(env.S3_BUCKET_ORIGINALS, photo.originalKey);
    await safeDeleteObject(env.S3_BUCKET_PREVIEWS, photo.thumbKey);
    await safeDeleteObject(env.S3_BUCKET_PREVIEWS, photo.previewKey);
  }

  await prisma.photo.updateMany({
    where: { id: { in: orphans.map((p) => p.id) } },
    data: {
      deletedAt: now,
      purgedFromStorageAt: now,
      errorReason: "GC automático: órfão > 48h",
    },
  });

  return orphans.length;
}

export async function purgeExpiredRetentionPhotos(): Promise<number> {
  const now = new Date();

  const expired = await prisma.photo.findMany({
    where: {
      purgedFromStorageAt: null,
      deletedAt: null,
      OR: [
        { storageExpiresAt: { lt: now } },
        {
          storageExpiresAt: null,
          event: { expiresAt: { lt: now } },
        },
      ],
    },
    take: 200,
    select: {
      id: true,
      originalKey: true,
      thumbKey: true,
      previewKey: true,
    },
  });

  if (expired.length === 0) {
    return 0;
  }

  for (const photo of expired) {
    await safeDeleteObject(env.S3_BUCKET_ORIGINALS, photo.originalKey);
    await safeDeleteObject(env.S3_BUCKET_PREVIEWS, photo.thumbKey);
    await safeDeleteObject(env.S3_BUCKET_PREVIEWS, photo.previewKey);
    await removeIndexedFacesForPhoto(photo.id).catch(() => undefined);
  }

  await prisma.photo.updateMany({
    where: { id: { in: expired.map((p) => p.id) } },
    data: {
      status: "removed",
      deletedAt: now,
      purgedFromStorageAt: now,
    },
  });

  return expired.length;
}
