import { HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

let cachedClient: S3Client | null = null;

export function isStorageConfigured(): boolean {
  return Boolean(
    env.S3_ENDPOINT && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY,
  );
}

export function getS3Client(): S3Client {
  if (!isStorageConfigured()) {
    throw new Error(
      "Object Storage não configurado (defina S3_ENDPOINT, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY).",
    );
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID!,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
      },
    });
  }

  return cachedClient;
}

export function getPublicPreviewUrl(key: string | null | undefined): string | null {
  if (!key) {
    return null;
  }

  const cleanKey = key.replace(/^\/+/, "");
  if (cleanKey.startsWith("demo/")) {
    return `/${cleanKey}`;
  }

  if (!env.S3_PUBLIC_BASE_URL) {
    return null;
  }

  const base = env.S3_PUBLIC_BASE_URL.replace(/\/+$/, "");
  return `${base}/${cleanKey}`;
}

export interface StorageHealthResult {
  configured: boolean;
  ok: boolean;
  status: "ok" | "not_configured" | "error";
  originalsBucket: boolean;
  previewsBucket: boolean;
  message?: string;
  error?: string;
}

export async function checkStorageHealth(): Promise<StorageHealthResult> {
  if (!isStorageConfigured()) {
    return {
      configured: false,
      ok: true,
      status: "not_configured",
      originalsBucket: false,
      previewsBucket: false,
      message:
        "Object Storage opcional na Etapa 1.1 (será configurado com Cloudflare R2 Free na Etapa 1.2).",
    };
  }

  try {
    const client = getS3Client();
    await client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET_ORIGINALS }));
    await client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET_PREVIEWS }));

    return {
      configured: true,
      ok: true,
      status: "ok",
      originalsBucket: true,
      previewsBucket: true,
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      status: "error",
      originalsBucket: false,
      previewsBucket: false,
      error:
        err instanceof Error
          ? err.message
          : "Erro desconhecido no Object Storage",
    };
  }
}
