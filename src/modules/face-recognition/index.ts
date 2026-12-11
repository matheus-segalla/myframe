import { readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getS3Client, isStorageConfigured } from "@/lib/storage";
import type { FaceMatchResult, FaceRecognitionProvider } from "./provider";
import { AwsRekognitionProvider } from "./providers/aws-rekognition";
import {
  formatPgVectorLiteral,
  LocalFaceRecognitionProvider,
} from "./providers/local";
import { MockFaceRecognitionProvider } from "./providers/mock";

export type { FaceMatchResult, FaceRecognitionProvider } from "./provider";

let cachedProvider: FaceRecognitionProvider | null = null;

export function getFaceRecognitionProvider(): FaceRecognitionProvider {
  if (!cachedProvider) {
    if (env.FACE_RECOGNITION_PROVIDER === "aws_rekognition") {
      cachedProvider = new AwsRekognitionProvider();
    } else if (env.FACE_RECOGNITION_PROVIDER === "mock") {
      cachedProvider = new MockFaceRecognitionProvider();
    } else {
      cachedProvider = new LocalFaceRecognitionProvider();
    }
  }
  return cachedProvider;
}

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

async function loadPhotoBufferForFaceIndexing(photo: {
  previewKey: string | null;
  originalKey: string;
}): Promise<Buffer> {
  if (isStorageConfigured()) {
    const s3 = getS3Client();
    const bucket = photo.previewKey
      ? env.S3_BUCKET_PREVIEWS
      : env.S3_BUCKET_ORIGINALS;
    const key = photo.previewKey || photo.originalKey;
    const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    return streamToBuffer(res.Body);
  }

  // Fallback dev/demo local: lê de public/ quando S3_ENDPOINT não está configurado
  const candidateKey = (photo.previewKey || photo.originalKey).replace(/^\/+/, "");
  const localPath = path.resolve(process.cwd(), "public", candidateKey);
  return readFile(localPath);
}

export async function indexFacesForPhoto(photoId: string): Promise<{
  faceCount: number;
  skipped?: boolean;
}> {
  const photo = await prisma.photo.findFirst({
    where: { id: photoId, status: "ready", deletedAt: null },
    include: {
      event: { select: { id: true, allowFaceSearch: true, deletedAt: true } },
    },
  });

  if (!photo || photo.event.deletedAt || !photo.event.allowFaceSearch) {
    return { faceCount: 0, skipped: true };
  }

  const imageBuffer = await loadPhotoBufferForFaceIndexing({
    previewKey: photo.previewKey,
    originalKey: photo.originalKey,
  });

  const provider = getFaceRecognitionProvider();
  const existingFaces = await prisma.photoFace.findMany({
    where: { photoId: photo.id },
    select: { externalFaceId: true },
  });
  const oldExternalIds = existingFaces
    .map((f) => f.externalFaceId)
    .filter((id): id is string => Boolean(id));

  if (oldExternalIds.length > 0) {
    await provider
      .deletePhotoFaces({
        eventId: photo.eventId,
        photoId: photo.id,
        externalFaceIds: oldExternalIds,
      })
      .catch(() => undefined);
  }

  const faces = await provider.indexPhotoFaces({
    eventId: photo.eventId,
    photoId: photo.id,
    imageBuffer,
  });

  await prisma.$transaction(async (tx) => {
    await tx.photoFace.deleteMany({ where: { photoId: photo.id } });

    for (const face of faces) {
      const id = randomUUID();
      const vectorLiteral =
        face.embedding && face.embedding.length === 1024
          ? formatPgVectorLiteral(face.embedding)
          : null;

      if (vectorLiteral) {
        await tx.$executeRaw`
          INSERT INTO photo_faces (
            id, event_id, photo_id, provider, external_face_id, embedding, confidence, bounding_box, created_at
          ) VALUES (
            ${id}::uuid,
            ${photo.eventId}::uuid,
            ${photo.id}::uuid,
            ${face.provider},
            ${face.externalFaceId ?? null},
            ${vectorLiteral}::vector,
            ${face.confidence ?? null},
            ${face.boundingBox ? JSON.stringify(face.boundingBox) : null}::jsonb,
            NOW()
          )
        `;
      } else {
        await tx.photoFace.create({
          data: {
            id,
            eventId: photo.eventId,
            photoId: photo.id,
            provider: face.provider,
            externalFaceId: face.externalFaceId ?? null,
            confidence: face.confidence ?? null,
            boundingBox: face.boundingBox
              ? {
                  x: face.boundingBox.x,
                  y: face.boundingBox.y,
                  width: face.boundingBox.width,
                  height: face.boundingBox.height,
                }
              : undefined,
          },
        });
      }
    }

    await tx.photo.update({
      where: { id: photo.id },
      data: {
        faceIndexedAt: new Date(),
        faceCount: faces.length,
      },
    });
  });

  return { faceCount: faces.length };
}

export async function searchEventPhotosByFace(input: {
  eventId: string;
  embedding?: number[];
  imageBuffer?: Buffer;
  threshold?: number;
  limit?: number;
}): Promise<FaceMatchResult[]> {
  const provider = getFaceRecognitionProvider();
  const threshold = input.threshold ?? env.FACE_MATCH_THRESHOLD;

  if (input.embedding && input.embedding.length > 0) {
    return provider.searchFacesByEmbedding({
      eventId: input.eventId,
      embedding: input.embedding,
      threshold,
      limit: input.limit,
    });
  }

  if (input.imageBuffer) {
    return provider.searchFacesByImage({
      eventId: input.eventId,
      imageBuffer: input.imageBuffer,
      threshold,
      limit: input.limit,
    });
  }

  throw new Error("Informe um embedding ou imagem de referência para busca facial.");
}

export async function removeIndexedFacesForPhoto(photoId: string): Promise<void> {
  const faces = await prisma.photoFace.findMany({
    where: { photoId },
    select: { eventId: true, externalFaceId: true },
  });

  if (faces.length === 0) return;

  const eventId = faces[0]!.eventId;
  const externalFaceIds = faces
    .map((f) => f.externalFaceId)
    .filter((id): id is string => Boolean(id));

  if (externalFaceIds.length > 0) {
    const provider = getFaceRecognitionProvider();
    await provider
      .deletePhotoFaces({ eventId, photoId, externalFaceIds })
      .catch(() => undefined);
  }

  await prisma.$transaction([
    prisma.photoFace.deleteMany({ where: { photoId } }),
    prisma.photo.update({
      where: { id: photoId },
      data: { faceIndexedAt: null, faceCount: 0 },
    }),
  ]);
}
