"use client";

const WORKER_SOURCE = `
self.onmessage = async (event) => {
  const { id, file } = event.data;
  try {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    const bytes = new Uint8Array(digest);
    let hex = "";
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, "0");
    }
    self.postMessage({ id, sha256: hex });
  } catch (err) {
    self.postMessage({ id, error: err && err.message ? err.message : "Erro ao calcular SHA-256" });
  }
};
`;

async function hashFileFallback(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function computeSha256Batch(
  items: Array<{ clientId: string; file: File }>,
  concurrency = 4,
): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  if (items.length === 0) {
    return results;
  }

  if (typeof Worker === "undefined" || typeof Blob === "undefined") {
    for (const item of items) {
      results.set(item.clientId, await hashFileFallback(item.file));
    }
    return results;
  }

  const blobUrl = URL.createObjectURL(
    new Blob([WORKER_SOURCE], { type: "application/javascript" }),
  );
  const workerCount = Math.min(concurrency, items.length);
  const workers = Array.from({ length: workerCount }, () => new Worker(blobUrl));

  let nextIndex = 0;

  try {
    await Promise.all(
      workers.map(
        (worker) =>
          new Promise<void>((resolve, reject) => {
            const dispatchNext = () => {
              if (nextIndex >= items.length) {
                resolve();
                return;
              }
              const current = items[nextIndex++];
              worker.postMessage({ id: current.clientId, file: current.file });
            };

            worker.onmessage = (e: MessageEvent<{ id: string; sha256?: string; error?: string }>) => {
              if (e.data.error || !e.data.sha256) {
                reject(new Error(e.data.error || "Falha no Web Worker SHA-256"));
                return;
              }
              results.set(e.data.id, e.data.sha256);
              dispatchNext();
            };

            worker.onerror = (err) => {
              reject(new Error(err.message || "Erro no Web Worker SHA-256"));
            };

            dispatchNext();
          }),
      ),
    );
  } finally {
    for (const w of workers) {
      w.terminate();
    }
    URL.revokeObjectURL(blobUrl);
  }

  return results;
}
