import "@/lib/load-env";
import { PgBoss } from "pg-boss";
import {
  MEDIA_INDEX_FACES_QUEUE,
  MEDIA_PROCESS_PHOTO_QUEUE,
  type MediaIndexFacesPayload,
  type MediaProcessPhotoPayload,
} from "@/lib/queue";
import { indexFacesForPhoto } from "@/modules/face-recognition";
import { processUploadedPhoto } from "@/modules/media";
import {
  cleanupOrphanPhotos,
  purgeExpiredRetentionPhotos,
} from "@/modules/media/maintenance";
import { refreshExpiringMercadoPagoTokens } from "@/modules/payments";

const SYSTEM_PING_QUEUE = "system.ping";
const MP_REFRESH_QUEUE = "payments.refresh-mp-tokens";
const MEDIA_ORPHAN_GC_QUEUE = "media.orphan-gc";
const MEDIA_RETENTION_PURGE_QUEUE = "media.retention-purge";

async function main() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DIRECT_URL ||
    process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL não configurada para iniciar o Worker.");
  }

  const boss = new PgBoss(connectionString);

  boss.on("error", (error) => {
    console.error("[worker] Erro no pg-boss:", error);
  });

  console.log("[worker] Iniciando pg-boss...");
  await boss.start();

  await boss.createQueue(SYSTEM_PING_QUEUE, {
    retryLimit: 3,
    retryBackoff: true,
  });

  await boss.createQueue(MEDIA_PROCESS_PHOTO_QUEUE, {
    retryLimit: 3,
    retryBackoff: true,
  });

  await boss.createQueue(MEDIA_INDEX_FACES_QUEUE, {
    retryLimit: 2,
    retryBackoff: true,
  });

  await boss.createQueue(MP_REFRESH_QUEUE, {
    retryLimit: 2,
    retryBackoff: true,
  });

  await boss.createQueue(MEDIA_ORPHAN_GC_QUEUE, {
    retryLimit: 2,
    retryBackoff: true,
  });

  await boss.createQueue(MEDIA_RETENTION_PURGE_QUEUE, {
    retryLimit: 2,
    retryBackoff: true,
  });

  await boss.work<{ source?: string }>(
    SYSTEM_PING_QUEUE,
    { pollingIntervalSeconds: 5 },
    async (jobs) => {
      for (const job of jobs) {
        console.log(`[worker] Job recebido (${SYSTEM_PING_QUEUE}):`, job.id, job.data);
      }
    },
  );

  await boss.work<MediaProcessPhotoPayload>(
    MEDIA_PROCESS_PHOTO_QUEUE,
    { pollingIntervalSeconds: 5, localConcurrency: 2, batchSize: 1 },
    async (jobs) => {
      for (const job of jobs) {
        console.log(`[worker] Processando foto ${job.data.photoId}...`);
        await processUploadedPhoto(job.data);
        console.log(`[worker] Foto ${job.data.photoId} pronta (ready).`);
      }
    },
  );

  await boss.work<MediaIndexFacesPayload>(
    MEDIA_INDEX_FACES_QUEUE,
    { pollingIntervalSeconds: 5, localConcurrency: 1, batchSize: 1 },
    async (jobs) => {
      for (const job of jobs) {
        console.log(`[worker] Indexando rostos da foto ${job.data.photoId}...`);
        const res = await indexFacesForPhoto(job.data.photoId);
        console.log(
          `[worker] Foto ${job.data.photoId}: ${res.faceCount} rosto(s) indexado(s).`,
        );
      }
    },
  );

  await boss.work(
    MP_REFRESH_QUEUE,
    { pollingIntervalSeconds: 30 },
    async () => {
      const count = await refreshExpiringMercadoPagoTokens();
      if (count > 0) {
        console.log(`[worker] Renovados ${count} token(s) OAuth do Mercado Pago.`);
      }
    },
  );

  await boss.schedule(MP_REFRESH_QUEUE, "0 * * * *", {});

  await boss.work(
    MEDIA_ORPHAN_GC_QUEUE,
    { pollingIntervalSeconds: 60 },
    async () => {
      const removed = await cleanupOrphanPhotos();
      if (removed > 0) {
        console.log(`[worker] GC semanal removeu ${removed} foto(s) órfã(s).`);
      }
    },
  );
  await boss.schedule(MEDIA_ORPHAN_GC_QUEUE, "0 3 * * 0", {});

  await boss.work(
    MEDIA_RETENTION_PURGE_QUEUE,
    { pollingIntervalSeconds: 60 },
    async () => {
      const purged = await purgeExpiredRetentionPhotos();
      if (purged > 0) {
        console.log(
          `[worker] Expurgo diário de retenção removeu ${purged} foto(s) expirada(s).`,
        );
      }
    },
  );
  await boss.schedule(MEDIA_RETENTION_PURGE_QUEUE, "0 4 * * *", {});

  console.log(
    `[worker] Pronto e consumindo '${MEDIA_PROCESS_PHOTO_QUEUE}' e '${SYSTEM_PING_QUEUE}'.`,
  );
  console.log(
    "[worker] DICA NEON FREE: Encerre este processo com Ctrl+C quando terminar de processar seus testes para permitir que o banco hiberne.",
  );

  const shutdown = async (signal: string) => {
    console.log(`[worker] Recebido ${signal}. Encerrando pg-boss...`);
    await boss.stop();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((error) => {
  console.error("[worker] Falha fatal ao iniciar:", error);
  process.exit(1);
});
