import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type {
  FaceMatchResult,
  FaceRecognitionProvider,
  IndexedFace,
} from "../provider";

function buildDeterministicEmbedding(seed: string): number[] {
  const hash = createHash("sha256").update(seed).digest();
  const vec = new Array<number>(1024).fill(0);
  for (let i = 0; i < 1024; i++) {
    vec[i] = ((hash[i % hash.length] ?? 128) - 128) / 128;
  }
  const norm = Math.hypot(...vec) || 1;
  return vec.map((v) => v / norm);
}

export class MockFaceRecognitionProvider implements FaceRecognitionProvider {
  readonly name = "mock" as const;

  async indexPhotoFaces(input: {
    eventId: string;
    photoId: string;
    imageBuffer: Buffer;
  }): Promise<IndexedFace[]> {
    const embedding = buildDeterministicEmbedding(
      `${input.eventId}:${input.photoId}:${input.imageBuffer.byteLength}`,
    );
    return [
      {
        provider: "mock",
        embedding,
        confidence: 0.99,
        boundingBox: { x: 0.25, y: 0.2, width: 0.3, height: 0.4 },
      },
    ];
  }

  async searchFacesByEmbedding(input: {
    eventId: string;
    embedding: number[];
    threshold: number;
    limit?: number;
  }): Promise<FaceMatchResult[]> {
    const photos = await prisma.photo.findMany({
      where: {
        eventId: input.eventId,
        status: "ready",
        deletedAt: null,
      },
      orderBy: [{ capturedAt: "desc" }, { createdAt: "desc" }],
      take: Math.min(input.limit ?? 20, 5),
      select: { id: true },
    });

    return photos.map((p, idx) => ({
      photoId: p.id,
      similarity: Math.max(input.threshold, 0.95 - idx * 0.03),
    }));
  }

  async searchFacesByImage(input: {
    eventId: string;
    imageBuffer: Buffer;
    threshold: number;
    limit?: number;
  }): Promise<FaceMatchResult[]> {
    const embedding = buildDeterministicEmbedding(
      `query:${input.eventId}:${input.imageBuffer.byteLength}`,
    );
    return this.searchFacesByEmbedding({
      eventId: input.eventId,
      embedding,
      threshold: input.threshold,
      limit: input.limit,
    });
  }

  async deletePhotoFaces(): Promise<void> {
    // Sem estado externo no provedor mock
  }
}
