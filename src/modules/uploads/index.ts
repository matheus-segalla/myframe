import { randomUUID } from "node:crypto";
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  PutObjectCommand,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { enqueuePhotoProcessingJobs } from "@/lib/queue";
import { getS3Client, isStorageConfigured } from "@/lib/storage";
import { getPlatformSettings } from "@/modules/settings";

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const SINGLE_PUT_THRESHOLD_BYTES = 15 * 1024 * 1024; // 15 MB
export const MULTIPART_PART_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const PRESIGN_TTL_SECONDS = 900; // 15 min
export const MAX_BATCH_ITEMS = 100;

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const createBatchSchema = z.object({
  eventId: z.string().uuid(),
  albumId: z.string().uuid().optional().nullable(),
  totalFiles: z.number().int().min(1).max(20_000),
});

export const checkHashesSchema = z.object({
  eventId: z.string().uuid(),
  files: z
    .array(
      z.object({
        clientId: z.string().min(1).max(120),
        sha256: z.string().regex(/^[a-f0-9]{64}$/i),
        filename: z.string().min(1).max(255),
        sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
      }),
    )
    .min(1)
    .max(MAX_BATCH_ITEMS),
});

export const presignBatchSchema = z.object({
  batchId: z.string().uuid(),
  files: z
    .array(
      z.object({
        clientId: z.string().min(1).max(120),
        sha256: z.string().regex(/^[a-f0-9]{64}$/i),
        filename: z.string().min(1).max(255),
        contentType: z.enum(ALLOWED_MIME_TYPES),
        sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
      }),
    )
    .min(1)
    .max(MAX_BATCH_ITEMS),
});

export const completeBatchSchema = z.object({
  batchId: z.string().uuid(),
  items: z
    .array(
      z.object({
        photoId: z.string().uuid(),
        mode: z.enum(["single", "multipart"]),
        uploadId: z.string().min(1).optional(),
        parts: z
          .array(
            z.object({
              partNumber: z.number().int().positive(),
              etag: z.string().min(1),
            }),
          )
          .optional(),
      }),
    )
    .min(1)
    .max(MAX_BATCH_ITEMS),
});

export const abortMultipartSchema = z.object({
  photoId: z.string().uuid(),
  uploadId: z.string().min(1),
});

export class UploadError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
  }
}

export async function createUploadBatch(params: {
  photographerId: string;
  eventId: string;
  albumId?: string | null;
  totalFiles: number;
}) {
  const event = await prisma.event.findFirst({
    where: {
      id: params.eventId,
      photographerId: params.photographerId,
      deletedAt: null,
    },
  });

  if (!event) {
    throw new UploadError("Evento não encontrado.", 404);
  }

  if (params.albumId) {
    const album = await prisma.album.findFirst({
      where: {
        id: params.albumId,
        eventId: event.id,
        photographerId: params.photographerId,
        deletedAt: null,
      },
    });
    if (!album) {
      throw new UploadError("Subálbum não encontrado neste evento.", 404);
    }
  }

  return prisma.uploadBatch.create({
    data: {
      eventId: event.id,
      albumId: params.albumId || null,
      photographerId: params.photographerId,
      totalFiles: params.totalFiles,
      status: "uploading",
    },
  });
}

export async function checkDuplicateHashes(params: {
  photographerId: string;
  eventId: string;
  files: z.infer<typeof checkHashesSchema>["files"];
}) {
  const event = await prisma.event.findFirst({
    where: {
      id: params.eventId,
      photographerId: params.photographerId,
      deletedAt: null,
    },
    select: { id: true },
  });

  if (!event) {
    throw new UploadError("Evento não encontrado.", 404);
  }

  const normalizedHashes = params.files.map((f) => f.sha256.toLowerCase());

  const existingPhotos = await prisma.photo.findMany({
    where: {
      eventId: event.id,
      photographerId: params.photographerId,
      deletedAt: null,
      fileHash: { in: normalizedHashes },
      status: { in: ["uploaded", "processing", "ready"] },
    },
    select: {
      id: true,
      fileHash: true,
      status: true,
    },
  });

  const existingByHash = new Map(
    existingPhotos.map((p) => [p.fileHash.toLowerCase(), p]),
  );

  const existing: Array<{ clientId: string; photoId: string; sha256: string; status: string }> = [];
  const missing: Array<{ clientId: string; sha256: string }> = [];

  for (const file of params.files) {
    const shaLower = file.sha256.toLowerCase();
    const match = existingByHash.get(shaLower);
    if (match) {
      existing.push({
        clientId: file.clientId,
        photoId: match.id,
        sha256: shaLower,
        status: match.status,
      });
    } else {
      missing.push({
        clientId: file.clientId,
        sha256: shaLower,
      });
    }
  }

  return { existing, missing };
}

export async function presignUploadBatch(params: {
  photographerId: string;
  batchId: string;
  files: z.infer<typeof presignBatchSchema>["files"];
}) {
  if (!isStorageConfigured()) {
    throw new UploadError(
      "Object Storage (Cloudflare R2) não configurado no .env. Preencha S3_ENDPOINT, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY conforme docs/EXTERNAL_SETUP_GUIDE.md (Fase B).",
      503,
    );
  }

  const batch = await prisma.uploadBatch.findFirst({
    where: {
      id: params.batchId,
      photographerId: params.photographerId,
    },
    include: {
      event: {
        select: { id: true, expiresAt: true },
      },
    },
  });

  if (!batch) {
    throw new UploadError("Lote de upload não encontrado.", 404);
  }

  const s3 = getS3Client();
  const results: Array<
    | {
        clientId: string;
        photoId: string;
        originalKey: string;
        mode: "single";
        url: string;
        headers: Record<string, string>;
      }
    | {
        clientId: string;
        photoId: string;
        originalKey: string;
        mode: "multipart";
        uploadId: string;
        partSize: number;
        parts: Array<{ partNumber: number; url: string }>;
      }
  > = [];

  for (const file of params.files) {
    const shaLower = file.sha256.toLowerCase();
    const ext = EXT_BY_MIME[file.contentType] ?? "jpg";

    let photo = await prisma.photo.findFirst({
      where: {
        eventId: batch.eventId,
        photographerId: params.photographerId,
        fileHash: shaLower,
        deletedAt: null,
        status: { in: ["pending_upload", "failed"] },
      },
    });

    if (!photo) {
      const photoId = randomUUID();
      const originalKey = `originals/${params.photographerId}/${batch.eventId}/${photoId}.${ext}`;
      photo = await prisma.photo.create({
        data: {
          id: photoId,
          eventId: batch.eventId,
          albumId: batch.albumId,
          photographerId: params.photographerId,
          uploadBatchId: batch.id,
          fileHash: shaLower,
          originalFilename: file.filename.slice(0, 255),
          originalKey,
          originalSizeBytes: BigInt(file.sizeBytes),
          status: "pending_upload",
          storageExpiresAt: batch.event.expiresAt,
        },
      });
    } else {
      photo = await prisma.photo.update({
        where: { id: photo.id },
        data: {
          uploadBatchId: batch.id,
          albumId: batch.albumId ?? photo.albumId,
          status: "pending_upload",
          errorReason: null,
        },
      });
    }

    if (file.sizeBytes <= SINGLE_PUT_THRESHOLD_BYTES) {
      const command = new PutObjectCommand({
        Bucket: env.S3_BUCKET_ORIGINALS,
        Key: photo.originalKey,
        ContentType: file.contentType,
        ContentLength: file.sizeBytes,
      });

      const url = await getSignedUrl(s3, command, {
        expiresIn: PRESIGN_TTL_SECONDS,
      });

      results.push({
        clientId: file.clientId,
        photoId: photo.id,
        originalKey: photo.originalKey,
        mode: "single",
        url,
        headers: {
          "Content-Type": file.contentType,
        },
      });
    } else {
      const createCmd = new CreateMultipartUploadCommand({
        Bucket: env.S3_BUCKET_ORIGINALS,
        Key: photo.originalKey,
        ContentType: file.contentType,
      });

      const created = await s3.send(createCmd);
      if (!created.UploadId) {
        throw new UploadError(
          "Falha ao iniciar multipart upload no Object Storage.",
          502,
        );
      }

      const partCount = Math.ceil(file.sizeBytes / MULTIPART_PART_SIZE_BYTES);
      const parts: Array<{ partNumber: number; url: string }> = [];

      for (let partNumber = 1; partNumber <= partCount; partNumber++) {
        const partCmd = new UploadPartCommand({
          Bucket: env.S3_BUCKET_ORIGINALS,
          Key: photo.originalKey,
          UploadId: created.UploadId,
          PartNumber: partNumber,
        });
        const partUrl = await getSignedUrl(s3, partCmd, {
          expiresIn: PRESIGN_TTL_SECONDS,
        });
        parts.push({ partNumber, url: partUrl });
      }

      results.push({
        clientId: file.clientId,
        photoId: photo.id,
        originalKey: photo.originalKey,
        mode: "multipart",
        uploadId: created.UploadId,
        partSize: MULTIPART_PART_SIZE_BYTES,
        parts,
      });
    }
  }

  return results;
}

export async function completeUploadBatch(params: {
  photographerId: string;
  batchId: string;
  items: z.infer<typeof completeBatchSchema>["items"];
}) {
  const batch = await prisma.uploadBatch.findFirst({
    where: {
      id: params.batchId,
      photographerId: params.photographerId,
    },
  });

  if (!batch) {
    throw new UploadError("Lote de upload não encontrado.", 404);
  }

  const photoIds = params.items.map((item) => item.photoId);
  const photos = await prisma.photo.findMany({
    where: {
      id: { in: photoIds },
      photographerId: params.photographerId,
      eventId: batch.eventId,
      deletedAt: null,
    },
  });

  const photoMap = new Map(photos.map((p) => [p.id, p]));
  if (photoMap.size !== new Set(photoIds).size) {
    throw new UploadError("Uma ou mais fotos não pertencem a este fotógrafo/lote.", 403);
  }

  const multipartItems = params.items.filter((item) => item.mode === "multipart");
  if (multipartItems.length > 0) {
    if (!isStorageConfigured()) {
      throw new UploadError("Object Storage não configurado.", 503);
    }
    const s3 = getS3Client();
    for (const item of multipartItems) {
      const photo = photoMap.get(item.photoId)!;
      if (!item.uploadId || !item.parts || item.parts.length === 0) {
        throw new UploadError(
          `Dados de multipart incompletos para a foto ${item.photoId}.`,
          400,
        );
      }

      const sortedParts = [...item.parts]
        .sort((a, b) => a.partNumber - b.partNumber)
        .map((p) => ({
          PartNumber: p.partNumber,
          ETag: p.etag,
        }));

      await s3.send(
        new CompleteMultipartUploadCommand({
          Bucket: env.S3_BUCKET_ORIGINALS,
          Key: photo.originalKey,
          UploadId: item.uploadId,
          MultipartUpload: { Parts: sortedParts },
        }),
      );
    }
  }

  const updatedPhotos = await prisma.$transaction(async (tx) => {
    await tx.photo.updateMany({
      where: {
        id: { in: photoIds },
        photographerId: params.photographerId,
        status: "pending_upload",
      },
      data: {
        status: "uploaded",
      },
    });

    const uploadedCount = await tx.photo.count({
      where: {
        uploadBatchId: batch.id,
        status: { in: ["uploaded", "processing", "ready"] },
      },
    });

    await tx.uploadBatch.update({
      where: { id: batch.id },
      data: {
        uploadedFiles: uploadedCount,
        status: uploadedCount >= batch.totalFiles ? "processing" : "uploading",
      },
    });

    return tx.photo.findMany({
      where: {
        id: { in: photoIds },
        status: "uploaded",
      },
      select: {
        id: true,
        eventId: true,
        photographerId: true,
        originalKey: true,
      },
    });
  });

  let enqueued = 0;
  let queueWarning: string | undefined;

  try {
    enqueued = await enqueuePhotoProcessingJobs(
      updatedPhotos.map((p) => ({
        photoId: p.id,
        eventId: p.eventId,
        photographerId: p.photographerId,
        originalKey: p.originalKey,
      })),
    );
  } catch (err) {
    queueWarning =
      err instanceof Error
        ? err.message
        : "Falha ao enfileirar jobs no pg-boss";
    console.error("[uploads/complete-batch] Aviso fila pg-boss:", queueWarning);
  }

  return {
    confirmed: updatedPhotos.length,
    enqueued,
    queueWarning,
  };
}

export async function abortMultipartUpload(params: {
  photographerId: string;
  photoId: string;
  uploadId: string;
}) {
  const photo = await prisma.photo.findFirst({
    where: {
      id: params.photoId,
      photographerId: params.photographerId,
      deletedAt: null,
    },
  });

  if (!photo) {
    throw new UploadError("Foto não encontrada.", 404);
  }

  if (isStorageConfigured()) {
    const s3 = getS3Client();
    await s3.send(
      new AbortMultipartUploadCommand({
        Bucket: env.S3_BUCKET_ORIGINALS,
        Key: photo.originalKey,
        UploadId: params.uploadId,
      }),
    );
  }

  await prisma.photo.update({
    where: { id: photo.id },
    data: {
      status: "failed",
      errorReason: "UPLOAD_ABORTED",
    },
  });
}

export async function getUploadBatchStatus(params: {
  photographerId: string;
  batchId: string;
}) {
  const batch = await prisma.uploadBatch.findFirst({
    where: {
      id: params.batchId,
      photographerId: params.photographerId,
    },
  });

  if (!batch) {
    throw new UploadError("Lote não encontrado.", 404);
  }

  const grouped = await prisma.photo.groupBy({
    by: ["status"],
    where: {
      uploadBatchId: batch.id,
      photographerId: params.photographerId,
      deletedAt: null,
    },
    _count: { _all: true },
  });

  const counts: Record<string, number> = {
    pending_upload: 0,
    uploaded: 0,
    processing: 0,
    ready: 0,
    failed: 0,
    rejected: 0,
  };

  for (const row of grouped) {
    counts[row.status] = row._count._all;
  }

  const settings = await getPlatformSettings();

  return {
    batch: {
      id: batch.id,
      eventId: batch.eventId,
      albumId: batch.albumId,
      totalFiles: batch.totalFiles,
      uploadedFiles: batch.uploadedFiles,
      processedFiles: counts.ready,
      failedFiles: counts.failed + counts.rejected,
      status: batch.status,
      createdAt: batch.createdAt,
      completedAt: batch.completedAt,
    },
    counts,
    pollingIntervalMs: settings.batch_polling_interval_ms,
  };
}

export async function retryFailedBatchPhotos(params: {
  photographerId: string;
  batchId: string;
}) {
  const batch = await prisma.uploadBatch.findFirst({
    where: {
      id: params.batchId,
      photographerId: params.photographerId,
    },
  });

  if (!batch) {
    throw new UploadError("Lote não encontrado.", 404);
  }

  const failedPhotos = await prisma.photo.findMany({
    where: {
      uploadBatchId: batch.id,
      photographerId: params.photographerId,
      status: "failed",
      deletedAt: null,
    },
    select: {
      id: true,
      eventId: true,
      photographerId: true,
      originalKey: true,
    },
  });

  if (failedPhotos.length === 0) {
    return { requeued: 0 };
  }

  await prisma.$transaction(async (tx) => {
    await tx.photo.updateMany({
      where: {
        id: { in: failedPhotos.map((p) => p.id) },
      },
      data: {
        status: "uploaded",
        errorReason: null,
      },
    });

    await tx.uploadBatch.update({
      where: { id: batch.id },
      data: {
        status: "processing",
        completedAt: null,
      },
    });
  });

  const enqueued = await enqueuePhotoProcessingJobs(
    failedPhotos.map((p) => ({
      photoId: p.id,
      eventId: p.eventId,
      photographerId: p.photographerId,
      originalKey: p.originalKey,
    })),
  );

  return { requeued: enqueued };
}
