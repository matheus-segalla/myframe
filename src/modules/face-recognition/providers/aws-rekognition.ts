import {
  CreateCollectionCommand,
  DeleteFacesCommand,
  IndexFacesCommand,
  RekognitionClient,
  SearchFacesByImageCommand,
} from "@aws-sdk/client-rekognition";
import { env } from "@/lib/env";
import type {
  FaceMatchResult,
  FaceRecognitionProvider,
  IndexedFace,
} from "../provider";

function getRekognitionClient(): RekognitionClient {
  if (!env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) {
    throw new Error(
      "AWS_ACCESS_KEY_ID e AWS_SECRET_ACCESS_KEY são obrigatórios para AWS Rekognition.",
    );
  }
  return new RekognitionClient({
    region: env.AWS_REKOGNITION_REGION || "us-east-1",
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

function getCollectionId(eventId: string): string {
  return `myframe-event-${eventId}`;
}

async function ensureCollection(
  client: RekognitionClient,
  collectionId: string,
): Promise<void> {
  try {
    await client.send(
      new CreateCollectionCommand({
        CollectionId: collectionId,
      }),
    );
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name !== "ResourceAlreadyExistsException") {
      throw err;
    }
  }
}

export class AwsRekognitionProvider implements FaceRecognitionProvider {
  readonly name = "aws_rekognition" as const;

  async indexPhotoFaces(input: {
    eventId: string;
    photoId: string;
    imageBuffer: Buffer;
  }): Promise<IndexedFace[]> {
    const client = getRekognitionClient();
    const collectionId = getCollectionId(input.eventId);
    await ensureCollection(client, collectionId);

    const res = await client.send(
      new IndexFacesCommand({
        CollectionId: collectionId,
        ExternalImageId: input.photoId,
        Image: { Bytes: input.imageBuffer },
        DetectionAttributes: ["DEFAULT"],
        MaxFaces: 25,
        QualityFilter: "AUTO",
      }),
    );

    const records = res.FaceRecords ?? [];
    return records
      .filter((r) => Boolean(r.Face?.FaceId))
      .map((r) => ({
        provider: "aws_rekognition" as const,
        externalFaceId: r.Face!.FaceId!,
        confidence: (r.Face?.Confidence ?? 0) / 100,
        boundingBox: r.Face?.BoundingBox
          ? {
              x: r.Face.BoundingBox.Left ?? 0,
              y: r.Face.BoundingBox.Top ?? 0,
              width: r.Face.BoundingBox.Width ?? 0,
              height: r.Face.BoundingBox.Height ?? 0,
            }
          : null,
      }));
  }

  async searchFacesByEmbedding(): Promise<FaceMatchResult[]> {
    throw new Error(
      "AWS Rekognition requer envio da imagem de referência (não aceita embedding local).",
    );
  }

  async searchFacesByImage(input: {
    eventId: string;
    imageBuffer: Buffer;
    threshold: number;
    limit?: number;
  }): Promise<FaceMatchResult[]> {
    const client = getRekognitionClient();
    const collectionId = getCollectionId(input.eventId);
    const thresholdPercent = Math.max(50, Math.min(99, input.threshold * 100));

    try {
      const res = await client.send(
        new SearchFacesByImageCommand({
          CollectionId: collectionId,
          Image: { Bytes: input.imageBuffer },
          FaceMatchThreshold: thresholdPercent,
          MaxFaces: Math.min(200, input.limit ?? 120),
          QualityFilter: "AUTO",
        }),
      );

      const bestByPhoto = new Map<string, number>();
      for (const match of res.FaceMatches ?? []) {
        const photoId = match.Face?.ExternalImageId;
        const similarity = (match.Similarity ?? 0) / 100;
        if (!photoId) continue;
        const prev = bestByPhoto.get(photoId) ?? 0;
        if (similarity > prev) {
          bestByPhoto.set(photoId, similarity);
        }
      }

      return Array.from(bestByPhoto.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([photoId, similarity]) => ({ photoId, similarity }));
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "ResourceNotFoundException" || name === "InvalidParameterException") {
        return [];
      }
      throw err;
    }
  }

  async deletePhotoFaces(input: {
    eventId: string;
    externalFaceIds: string[];
  }): Promise<void> {
    if (input.externalFaceIds.length === 0) return;
    const client = getRekognitionClient();
    const collectionId = getCollectionId(input.eventId);

    try {
      await client.send(
        new DeleteFacesCommand({
          CollectionId: collectionId,
          FaceIds: input.externalFaceIds,
        }),
      );
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name !== "ResourceNotFoundException") {
        throw err;
      }
    }
  }
}
