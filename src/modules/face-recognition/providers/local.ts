import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import type {
  FaceMatchResult,
  FaceRecognitionProvider,
  IndexedFace,
} from "../provider";

type HumanInstance = import("@vladmandic/human").Human;

const globalForHuman = globalThis as unknown as {
  myframeHumanPromise?: Promise<HumanInstance>;
};

async function getNodeHuman(): Promise<HumanInstance> {
  if (!globalForHuman.myframeHumanPromise) {
    globalForHuman.myframeHumanPromise = (async () => {
      const humanWasmUrl = pathToFileURL(
        path.resolve(
          process.cwd(),
          "node_modules",
          "@vladmandic",
          "human",
          "dist",
          "human.node-wasm.js",
        ),
      ).href;
      const { Human } = (await import(
        /* webpackIgnore: true */ humanWasmUrl
      )) as typeof import("@vladmandic/human");
      const modelsDir = path.resolve(
        process.cwd(),
        "node_modules",
        "@vladmandic",
        "human",
        "models",
      );
      const modelBasePath = pathToFileURL(modelsDir + path.sep).href;

      const human = new Human({
        modelBasePath,
        backend: "cpu",
        cacheSensitivity: 0,
        async: false,
        filter: { enabled: false },
        face: {
          enabled: true,
          detector: {
            enabled: true,
            rotation: true,
            maxDetected: 25,
            minConfidence: 0.4,
            return: false,
          },
          mesh: { enabled: true },
          description: { enabled: true },
          emotion: { enabled: false },
          iris: { enabled: false },
          antispoof: { enabled: false },
          liveness: { enabled: false },
        },
        body: { enabled: false },
        hand: { enabled: false },
        object: { enabled: false },
        gesture: { enabled: false },
        segmentation: { enabled: false },
      });

      await human.load();
      await human.warmup();
      return human;
    })();
  }

  return globalForHuman.myframeHumanPromise;
}

function normalizeVector(vec: number[]): number[] {
  const norm = Math.hypot(...vec);
  if (!norm || !Number.isFinite(norm)) return vec;
  return vec.map((v) => v / norm);
}

export function formatPgVectorLiteral(vec: number[]): string {
  return `[${vec.map((n) => (Number.isFinite(n) ? n.toFixed(6) : "0")).join(",")}]`;
}

async function extractFacesFromBuffer(
  imageBuffer: Buffer,
): Promise<
  Array<{
    embedding: number[];
    confidence: number;
    boundingBox: { x: number; y: number; width: number; height: number };
  }>
> {
  const human = await getNodeHuman();

  const { data, info } = await sharp(imageBuffer)
    .rotate()
    .resize({
      width: 1024,
      height: 1024,
      fit: "inside",
      withoutEnlargement: true,
    })
    .removeAlpha()
    .toColorspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });

  const tensor = human.tf.tensor3d(
    new Uint8Array(data),
    [info.height, info.width, info.channels],
    "int32",
  );

  try {
    const result = await human.detect(tensor);
    const faces = result.face ?? [];

    const extracted: Array<{
      embedding: number[];
      confidence: number;
      boundingBox: { x: number; y: number; width: number; height: number };
    }> = [];

    for (const face of faces) {
      if (!face.embedding || face.embedding.length !== 1024) continue;
      const [bx, by, bw, bh] = face.boxRaw ?? [0, 0, 0, 0];
      extracted.push({
        embedding: normalizeVector(Array.from(face.embedding)),
        confidence: face.faceScore ?? face.boxScore ?? face.score ?? 0,
        boundingBox: {
          x: Number(bx.toFixed(4)),
          y: Number(by.toFixed(4)),
          width: Number(bw.toFixed(4)),
          height: Number(bh.toFixed(4)),
        },
      });
    }

    return extracted;
  } finally {
    human.tf.dispose(tensor);
  }
}

export class LocalFaceRecognitionProvider implements FaceRecognitionProvider {
  readonly name = "local" as const;

  async indexPhotoFaces(input: {
    imageBuffer: Buffer;
  }): Promise<IndexedFace[]> {
    const faces = await extractFacesFromBuffer(input.imageBuffer);
    return faces.map((f) => ({
      provider: "local",
      embedding: f.embedding,
      confidence: f.confidence,
      boundingBox: f.boundingBox,
    }));
  }

  async searchFacesByEmbedding(input: {
    eventId: string;
    embedding: number[];
    threshold: number;
    limit?: number;
  }): Promise<FaceMatchResult[]> {
    if (input.embedding.length !== 1024) {
      throw new Error("Embedding facial inválido (esperado 1024 dimensões).");
    }

    const normalized = normalizeVector(input.embedding);
    const vectorLiteral = formatPgVectorLiteral(normalized);
    const safeLimit = Math.max(1, Math.min(200, input.limit ?? 120));

    const rows = await prisma.$queryRaw<
      Array<{ photo_id: string; similarity: number }>
    >`
      SELECT
        pf.photo_id,
        MAX(1 - (pf.embedding <=> ${vectorLiteral}::vector)) AS similarity
      FROM photo_faces pf
      INNER JOIN photos p ON p.id = pf.photo_id
      WHERE pf.event_id = ${input.eventId}::uuid
        AND pf.embedding IS NOT NULL
        AND p.status = 'ready'
        AND p.deleted_at IS NULL
        AND (1 - (pf.embedding <=> ${vectorLiteral}::vector)) >= ${input.threshold}
      GROUP BY pf.photo_id
      ORDER BY similarity DESC
      LIMIT ${safeLimit}
    `;

    return rows.map((r) => ({
      photoId: r.photo_id,
      similarity: Number(r.similarity),
    }));
  }

  async searchFacesByImage(input: {
    eventId: string;
    imageBuffer: Buffer;
    threshold: number;
    limit?: number;
  }): Promise<FaceMatchResult[]> {
    const faces = await extractFacesFromBuffer(input.imageBuffer);
    if (faces.length === 0) {
      return [];
    }

    // Usa o rosto principal (maior área ou maior confiança)
    const primaryFace = [...faces].sort((a, b) => {
      const areaA = a.boundingBox.width * a.boundingBox.height;
      const areaB = b.boundingBox.width * b.boundingBox.height;
      return areaB - areaA;
    })[0];

    return this.searchFacesByEmbedding({
      eventId: input.eventId,
      embedding: primaryFace.embedding,
      threshold: input.threshold,
      limit: input.limit,
    });
  }

  async deletePhotoFaces(): Promise<void> {
    // Embeddings locais ficam apenas no PostgreSQL (photo_faces), removidos via Prisma.
  }
}
