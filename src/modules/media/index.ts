import { createHash } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import exifr from "exifr";
import sharp, { type Metadata } from "sharp";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import {
  enqueueFaceIndexingJobs,
  type MediaProcessPhotoPayload,
} from "@/lib/queue";
import { getS3Client, isStorageConfigured } from "@/lib/storage";
import { getPlatformSettings } from "@/modules/settings";

const MIN_DIMENSION_PX = 800;
const THUMB_MAX_WIDTH = 400;
const PREVIEW_MAX_WIDTH = 1200;
const LIMIT_INPUT_PIXELS = 268_402_689; // ~16k x 16k proteção contra decompression bombs
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

async function streamToBuffer(body: unknown): Promise<Buffer> {
  if (!body) {
    throw new Error("Corpo vazio retornado pelo Object Storage.");
  }

  if (
    typeof body === "object" &&
    "transformToByteArray" in body &&
    typeof (body as { transformToByteArray: () => Promise<Uint8Array> })
      .transformToByteArray === "function"
  ) {
    const arr = await (
      body as { transformToByteArray: () => Promise<Uint8Array> }
    ).transformToByteArray();
    return Buffer.from(arr);
  }

  const chunks: Buffer[] = [];
  for await (const chunk of body as AsyncIterable<Uint8Array>) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function buildTiledWatermarkSvg(
  width: number,
  height: number,
  label: string,
  opacity: number,
): Buffer {
  const safeW = Math.max(100, width);
  const safeH = Math.max(100, height);
  const fontSize = Math.max(14, Math.round(Math.min(safeW, safeH) * 0.045));
  const stepX = Math.max(170, Math.round(fontSize * 9.5));
  const stepY = Math.max(110, Math.round(fontSize * 5.2));

  const texts: string[] = [];
  for (let y = -safeH; y < safeH * 2; y += stepY) {
    for (let x = -safeW; x < safeW * 2; x += stepX) {
      texts.push(
        `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="700" fill="#ffffff" fill-opacity="${opacity}" stroke="#000000" stroke-opacity="${(opacity * 0.55).toFixed(2)}" stroke-width="1" transform="rotate(-30 ${x} ${y})">${label}</text>`,
      );
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${safeW}" height="${safeH}" viewBox="0 0 ${safeW} ${safeH}">${texts.join("")}</svg>`;
  return Buffer.from(svg, "utf8");
}

async function recalculateUploadBatch(uploadBatchId: string | null) {
  if (!uploadBatchId) return;

  const batch = await prisma.uploadBatch.findUnique({
    where: { id: uploadBatchId },
    select: { id: true, totalFiles: true, completedAt: true },
  });
  if (!batch) return;

  const grouped = await prisma.photo.groupBy({
    by: ["status"],
    where: { uploadBatchId, deletedAt: null },
    _count: { _all: true },
  });

  const counts: Record<string, number> = {};
  for (const row of grouped) {
    counts[row.status] = row._count._all;
  }

  const uploadedFiles =
    (counts.uploaded ?? 0) +
    (counts.processing ?? 0) +
    (counts.ready ?? 0);
  const processedFiles = counts.ready ?? 0;
  const failedFiles = (counts.failed ?? 0) + (counts.rejected ?? 0);
  const inFlight =
    (counts.pending_upload ?? 0) +
    (counts.uploaded ?? 0) +
    (counts.processing ?? 0);

  let nextStatus = "processing";
  let completedAt: Date | null = null;

  if (inFlight === 0 && uploadedFiles + failedFiles >= batch.totalFiles) {
    if (failedFiles === 0) {
      nextStatus = "completed";
    } else if (processedFiles > 0) {
      nextStatus = "partial_error";
    } else {
      nextStatus = "failed";
    }
    completedAt = batch.completedAt ?? new Date();
  }

  await prisma.uploadBatch.update({
    where: { id: batch.id },
    data: {
      uploadedFiles,
      processedFiles,
      failedFiles,
      status: nextStatus,
      completedAt,
    },
  });
}

async function sanitizeOriginalBuffer(
  inputBuffer: Buffer,
  format: string,
): Promise<{ buffer: Buffer; contentType: string }> {
  const pipeline = sharp(inputBuffer, { limitInputPixels: LIMIT_INPUT_PIXELS }).rotate();
  if (format === "png") {
    return {
      buffer: await pipeline.png().toBuffer(),
      contentType: "image/png",
    };
  }
  if (format === "webp") {
    return {
      buffer: await pipeline.webp({ quality: 95 }).toBuffer(),
      contentType: "image/webp",
    };
  }
  return {
    buffer: await pipeline.jpeg({ quality: 95, mozjpeg: true }).toBuffer(),
    contentType: "image/jpeg",
  };
}

export async function processUploadedPhoto(
  payload: MediaProcessPhotoPayload,
): Promise<void> {
  if (!isStorageConfigured()) {
    throw new Error("Object Storage não configurado para processar mídia.");
  }

  const photo = await prisma.photo.findFirst({
    where: {
      id: payload.photoId,
      eventId: payload.eventId,
      photographerId: payload.photographerId,
      deletedAt: null,
    },
    include: {
      event: {
        select: { id: true, originalMetadataPolicy: true, allowFaceSearch: true },
      },
    },
  });

  if (!photo || photo.status === "removed") {
    return;
  }

  await prisma.photo.update({
    where: { id: photo.id },
    data: { status: "processing", errorReason: null },
  });

  const s3 = getS3Client();

  try {
    const getRes = await s3.send(
      new GetObjectCommand({
        Bucket: env.S3_BUCKET_ORIGINALS,
        Key: photo.originalKey,
      }),
    );

    const inputBuffer = await streamToBuffer(getRes.Body);

    // 1. Validação por magic bytes + dimensões via Sharp
    let metadata: Metadata;
    try {
      metadata = await sharp(inputBuffer, {
        limitInputPixels: LIMIT_INPUT_PIXELS,
      }).metadata();
    } catch {
      await s3
        .send(
          new DeleteObjectCommand({
            Bucket: env.S3_BUCKET_ORIGINALS,
            Key: photo.originalKey,
          }),
        )
        .catch(() => undefined);

      await prisma.photo.update({
        where: { id: photo.id },
        data: { status: "rejected", errorReason: "CORRUPTED_FILE" },
      });
      await recalculateUploadBatch(photo.uploadBatchId);
      return;
    }

    if (
      !metadata.format ||
      !ALLOWED_FORMATS.has(metadata.format) ||
      !metadata.width ||
      !metadata.height ||
      Math.max(metadata.width, metadata.height) < MIN_DIMENSION_PX
    ) {
      await s3
        .send(
          new DeleteObjectCommand({
            Bucket: env.S3_BUCKET_ORIGINALS,
            Key: photo.originalKey,
          }),
        )
        .catch(() => undefined);

      await prisma.photo.update({
        where: { id: photo.id },
        data: { status: "rejected", errorReason: "INVALID_IMAGE" },
      });
      await recalculateUploadBatch(photo.uploadBatchId);
      return;
    }

    // 2. Extrair APENAS DateTimeOriginal/CreateDate antes do strip (nunca salvar exif_json/GPS)
    let capturedAt: Date | null = null;
    try {
      const parsedExif = await exifr.parse(inputBuffer, {
        pick: ["DateTimeOriginal", "CreateDate"],
      });
      const candidate =
        parsedExif?.DateTimeOriginal ?? parsedExif?.CreateDate ?? null;
      if (candidate instanceof Date && !Number.isNaN(candidate.getTime())) {
        capturedAt = candidate;
      }
    } catch {
      capturedAt = null;
    }

    // 3. Política configurável de metadados do original entregue
    const settings = await getPlatformSettings();
    const effectivePolicy =
      photo.event.originalMetadataPolicy ?? settings.original_metadata_policy;

    if (
      effectivePolicy === "strip_gps" ||
      effectivePolicy === "strip_all_exif"
    ) {
      const sanitized = await sanitizeOriginalBuffer(
        inputBuffer,
        metadata.format,
      );
      await s3.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET_ORIGINALS,
          Key: photo.originalKey,
          Body: sanitized.buffer,
          ContentType: sanitized.contentType,
        }),
      );
    }

    // 4. Normalização (.rotate()) + Cor dominante + Derivados WebP SEM EXIF/GPS
    const normalizedBuffer = await sharp(inputBuffer, {
      limitInputPixels: LIMIT_INPUT_PIXELS,
    })
      .rotate()
      .toBuffer();

    const normalizedMeta = await sharp(normalizedBuffer, {
      limitInputPixels: LIMIT_INPUT_PIXELS,
    }).metadata();

    const finalWidth = normalizedMeta.width ?? metadata.width;
    const finalHeight = normalizedMeta.height ?? metadata.height;

    const stats = await sharp(normalizedBuffer)
      .resize(32, 32, { fit: "inside" })
      .stats();
    const dominantColor = rgbToHex(
      stats.dominant.r,
      stats.dominant.g,
      stats.dominant.b,
    );

    // Thumb ~400px WebP q75 + Marca d'água em tiling
    const thumbBase = await sharp(normalizedBuffer)
      .resize({ width: THUMB_MAX_WIDTH, height: THUMB_MAX_WIDTH, fit: "inside", withoutEnlargement: true })
      .toBuffer({ resolveWithObject: true });

    const thumbWatermark = buildTiledWatermarkSvg(
      thumbBase.info.width,
      thumbBase.info.height,
      "MYFRAME · PRÉVIA",
      0.22,
    );

    const thumbWebp = await sharp(thumbBase.data)
      .composite([{ input: thumbWatermark, top: 0, left: 0 }])
      .webp({ quality: 75 })
      .toBuffer();

    // Preview ~1200px WebP q80 + Marca d'água em tiling
    const previewBase = await sharp(normalizedBuffer)
      .resize({ width: PREVIEW_MAX_WIDTH, height: PREVIEW_MAX_WIDTH, fit: "inside", withoutEnlargement: true })
      .toBuffer({ resolveWithObject: true });

    const previewWatermark = buildTiledWatermarkSvg(
      previewBase.info.width,
      previewBase.info.height,
      "MYFRAME · PRÉVIA PROTEGIDA",
      0.28,
    );

    const previewWebp = await sharp(previewBase.data)
      .composite([{ input: previewWatermark, top: 0, left: 0 }])
      .webp({ quality: 80 })
      .toBuffer();

    const hash8 = createHash("sha256")
      .update(previewWebp)
      .digest("hex")
      .slice(0, 8);

    const thumbKey = `previews/${photo.eventId}/${photo.id}/thumb-400-${hash8}.webp`;
    const previewKey = `previews/${photo.eventId}/${photo.id}/preview-1200-${hash8}.webp`;

    await Promise.all([
      s3.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET_PREVIEWS,
          Key: thumbKey,
          Body: thumbWebp,
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        }),
      ),
      s3.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET_PREVIEWS,
          Key: previewKey,
          Body: previewWebp,
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        }),
      ),
    ]);

    await prisma.photo.update({
      where: { id: photo.id },
      data: {
        status: "ready",
        thumbKey,
        previewKey,
        width: finalWidth,
        height: finalHeight,
        dominantColor,
        capturedAt,
        errorReason: null,
      },
    });

    await recalculateUploadBatch(photo.uploadBatchId);

    if (photo.event.allowFaceSearch) {
      await enqueueFaceIndexingJobs([
        { photoId: photo.id, eventId: photo.eventId },
      ]).catch((err) => {
        console.warn("[media] Falha ao enfileirar indexação facial:", err);
      });
    }
  } catch (err) {
    const reason =
      err instanceof Error ? err.message.slice(0, 240) : "PROCESSING_ERROR";
    await prisma.photo.update({
      where: { id: photo.id },
      data: { status: "failed", errorReason: reason },
    });
    await recalculateUploadBatch(photo.uploadBatchId);
    throw err;
  }
}
