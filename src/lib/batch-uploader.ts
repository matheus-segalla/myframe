"use client";

import { computeSha256Batch } from "@/lib/sha256-worker";

export const CLIENT_ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const CLIENT_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const BLOCK_SIZE = 50;
const UPLOAD_CONCURRENCY = 4;
const MAX_RETRIES = 3;

export type UploadItemStatus =
  | "queued"
  | "hashing"
  | "uploading"
  | "done"
  | "skipped_duplicate"
  | "failed"
  | "rejected_local";

export interface UploadQueueItem {
  clientId: string;
  file: File;
  filename: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  sizeBytes: number;
  sha256?: string;
  photoId?: string;
  uploadId?: string;
  progress: number; // 0..100
  status: UploadItemStatus;
  error?: string;
}

type PresignedItem =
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
    };

function inferMimeType(
  file: File,
): "image/jpeg" | "image/png" | "image/webp" | null {
  if (CLIENT_ALLOWED_MIME_TYPES.has(file.type)) {
    return file.type as "image/jpeg" | "image/png" | "image/webp";
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return null;
}

export function prepareUploadItems(files: File[]): UploadQueueItem[] {
  return files.map((file, idx) => {
    const clientId = `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`;
    const mime = inferMimeType(file);
    if (!mime) {
      return {
        clientId,
        file,
        filename: file.name,
        contentType: "image/jpeg",
        sizeBytes: file.size,
        progress: 0,
        status: "rejected_local",
        error: "Formato não suportado (use JPG, PNG ou WebP).",
      };
    }
    if (file.size <= 0 || file.size > CLIENT_MAX_FILE_SIZE_BYTES) {
      return {
        clientId,
        file,
        filename: file.name,
        contentType: mime,
        sizeBytes: file.size,
        progress: 0,
        status: "rejected_local",
        error: "Tamanho inválido (máximo 25 MB por foto).",
      };
    }
    return {
      clientId,
      file,
      filename: file.name,
      contentType: mime,
      sizeBytes: file.size,
      progress: 0,
      status: "queued",
    };
  });
}

function uploadBlobWithProgress(params: {
  url: string;
  body: Blob;
  headers?: Record<string, string>;
  onProgress: (loaded: number, total: number) => void;
  signal: AbortSignal;
}): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", params.url, true);

    if (params.headers) {
      for (const [k, v] of Object.entries(params.headers)) {
        xhr.setRequestHeader(k, v);
      }
    }

    const abortHandler = () => {
      xhr.abort();
      reject(new Error("Upload cancelado/pausado."));
    };
    params.signal.addEventListener("abort", abortHandler, { once: true });

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        params.onProgress(ev.loaded, ev.total);
      }
    };

    xhr.onload = () => {
      params.signal.removeEventListener("abort", abortHandler);
      if (xhr.status >= 200 && xhr.status < 300) {
        const etag = xhr.getResponseHeader("ETag") || `"etag-${Date.now()}"`;
        resolve(etag.replace(/"/g, ""));
      } else {
        reject(new Error(`Storage retornou HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      params.signal.removeEventListener("abort", abortHandler);
      reject(new Error("Erro de rede/CORS ao enviar para o Storage."));
    };

    xhr.send(params.body);
  });
}

async function withRetry<T>(
  fn: () => Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  let attempt = 0;
  while (true) {
    if (signal.aborted) {
      throw new Error("Operação interrompida.");
    }
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      if (attempt >= MAX_RETRIES || signal.aborted) {
        throw err;
      }
      const delayMs = 800 * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

export async function runBatchUpload(params: {
  eventId: string;
  albumId?: string | null;
  items: UploadQueueItem[];
  signal: AbortSignal;
  onItemUpdate: (clientId: string, patch: Partial<UploadQueueItem>) => void;
  onBatchCreated: (batchId: string) => void;
}): Promise<{ batchId: string }> {
  const candidates = params.items.filter((i) => i.status === "queued" || i.status === "failed");
  if (candidates.length === 0) {
    throw new Error("Não há arquivos pendentes válidos para enviar.");
  }

  const batchRes = await fetch("/api/uploads/batches", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventId: params.eventId,
      albumId: params.albumId || null,
      totalFiles: candidates.length,
    }),
    signal: params.signal,
  });

  if (!batchRes.ok) {
    const data = await batchRes.json().catch(() => ({}));
    throw new Error(data.error || "Falha ao criar lote de upload.");
  }

  const { batch } = (await batchRes.json()) as { batch: { id: string } };
  params.onBatchCreated(batch.id);

  for (let offset = 0; offset < candidates.length; offset += BLOCK_SIZE) {
    if (params.signal.aborted) break;

    const block = candidates.slice(offset, offset + BLOCK_SIZE);

    for (const item of block) {
      params.onItemUpdate(item.clientId, { status: "hashing", error: undefined });
    }

    const hashes = await computeSha256Batch(
      block.map((b) => ({ clientId: b.clientId, file: b.file })),
      UPLOAD_CONCURRENCY,
    );

    for (const item of block) {
      item.sha256 = hashes.get(item.clientId);
      params.onItemUpdate(item.clientId, { sha256: item.sha256 });
    }

    const checkRes = await fetch("/api/uploads/check-hashes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId: params.eventId,
        files: block.map((b) => ({
          clientId: b.clientId,
          sha256: b.sha256!,
          filename: b.filename,
          sizeBytes: b.sizeBytes,
        })),
      }),
      signal: params.signal,
    });

    if (!checkRes.ok) {
      const data = await checkRes.json().catch(() => ({}));
      throw new Error(data.error || "Falha ao verificar duplicidades.");
    }

    const checkData = (await checkRes.json()) as {
      existing: Array<{ clientId: string; photoId: string }>;
      missing: Array<{ clientId: string }>;
    };

    const existingIds = new Set(checkData.existing.map((e) => e.clientId));
    for (const ex of checkData.existing) {
      params.onItemUpdate(ex.clientId, {
        photoId: ex.photoId,
        progress: 100,
        status: "skipped_duplicate",
      });
    }

    const toUpload = block.filter((b) => !existingIds.has(b.clientId));
    if (toUpload.length === 0) {
      continue;
    }

    const presignRes = await fetch("/api/uploads/presign-batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        batchId: batch.id,
        files: toUpload.map((b) => ({
          clientId: b.clientId,
          sha256: b.sha256!,
          filename: b.filename,
          contentType: b.contentType,
          sizeBytes: b.sizeBytes,
        })),
      }),
      signal: params.signal,
    });

    if (!presignRes.ok) {
      const data = await presignRes.json().catch(() => ({}));
      throw new Error(data.error || "Falha ao gerar URLs assinadas de upload.");
    }

    const { items: presigned } = (await presignRes.json()) as {
      items: PresignedItem[];
    };

    const presignedByClient = new Map(presigned.map((p) => [p.clientId, p]));
    const completedItems: Array<{
      photoId: string;
      mode: "single" | "multipart";
      uploadId?: string;
      parts?: Array<{ partNumber: number; etag: string }>;
    }> = [];

    let cursor = 0;

    const runWorker = async () => {
      while (cursor < toUpload.length && !params.signal.aborted) {
        const item = toUpload[cursor++];
        const spec = presignedByClient.get(item.clientId);
        if (!spec) continue;

        params.onItemUpdate(item.clientId, {
          photoId: spec.photoId,
          uploadId: spec.mode === "multipart" ? spec.uploadId : undefined,
          status: "uploading",
          progress: 0,
        });

        try {
          if (spec.mode === "single") {
            await withRetry(
              () =>
                uploadBlobWithProgress({
                  url: spec.url,
                  body: item.file,
                  headers: spec.headers,
                  signal: params.signal,
                  onProgress: (loaded, total) => {
                    const pct = total > 0 ? Math.round((loaded / total) * 100) : 0;
                    params.onItemUpdate(item.clientId, { progress: pct });
                  },
                }),
              params.signal,
            );

            completedItems.push({
              photoId: spec.photoId,
              mode: "single",
            });
          } else {
            const uploadedParts: Array<{ partNumber: number; etag: string }> = [];
            for (const part of spec.parts) {
              const start = (part.partNumber - 1) * spec.partSize;
              const end = Math.min(start + spec.partSize, item.sizeBytes);
              const slice = item.file.slice(start, end);

              const etag = await withRetry(
                () =>
                  uploadBlobWithProgress({
                    url: part.url,
                    body: slice,
                    signal: params.signal,
                    onProgress: (loaded) => {
                      const totalUploaded = start + loaded;
                      const pct = Math.min(
                        99,
                        Math.round((totalUploaded / item.sizeBytes) * 100),
                      );
                      params.onItemUpdate(item.clientId, { progress: pct });
                    },
                  }),
                params.signal,
              );

              uploadedParts.push({ partNumber: part.partNumber, etag });
            }

            completedItems.push({
              photoId: spec.photoId,
              mode: "multipart",
              uploadId: spec.uploadId,
              parts: uploadedParts,
            });
          }

          params.onItemUpdate(item.clientId, { progress: 100, status: "done" });
        } catch (err) {
          if (spec.mode === "multipart" && params.signal.aborted) {
            void fetch("/api/uploads/abort-multipart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                photoId: spec.photoId,
                uploadId: spec.uploadId,
              }),
            });
          }

          params.onItemUpdate(item.clientId, {
            status: "failed",
            error:
              err instanceof Error ? err.message : "Falha no envio do arquivo.",
          });
        }
      }
    };

    await Promise.all(
      Array.from(
        { length: Math.min(UPLOAD_CONCURRENCY, toUpload.length) },
        () => runWorker(),
      ),
    );

    if (completedItems.length > 0) {
      const completeRes = await fetch("/api/uploads/complete-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: batch.id,
          items: completedItems,
        }),
      });

      if (!completeRes.ok) {
        const data = await completeRes.json().catch(() => ({}));
        throw new Error(data.error || "Falha ao confirmar lote enviado.");
      }
    }
  }

  return { batchId: batch.id };
}
