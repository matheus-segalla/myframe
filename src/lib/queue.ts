import { PgBoss } from "pg-boss";
import { env } from "@/lib/env";

export const MEDIA_PROCESS_PHOTO_QUEUE = "media.process-photo";
export const MEDIA_INDEX_FACES_QUEUE = "media.index-faces";

export interface MediaProcessPhotoPayload {
  photoId: string;
  eventId: string;
  photographerId: string;
  originalKey: string;
}

export interface MediaIndexFacesPayload {
  photoId: string;
  eventId: string;
}

const globalForBoss = globalThis as unknown as {
  pgBossInstance?: PgBoss;
  pgBossStartPromise?: Promise<PgBoss>;
  pgBossQueuesReady?: Set<string>;
};

async function getStartedBoss(): Promise<PgBoss> {
  if (!globalForBoss.pgBossStartPromise) {
    const connectionString =
      env.DATABASE_URL_UNPOOLED || env.DIRECT_URL || env.DATABASE_URL;
    const boss = new PgBoss(connectionString);
    boss.on("error", (error) => {
      console.error("[queue] Erro no pg-boss:", error);
    });

    globalForBoss.pgBossInstance = boss;
    globalForBoss.pgBossQueuesReady = new Set();
    globalForBoss.pgBossStartPromise = boss.start().then(() => boss);
  }

  return globalForBoss.pgBossStartPromise;
}

export async function enqueuePhotoProcessingJobs(
  jobs: MediaProcessPhotoPayload[],
): Promise<number> {
  if (jobs.length === 0) {
    return 0;
  }

  const boss = await getStartedBoss();
  const readySet = globalForBoss.pgBossQueuesReady!;

  if (!readySet.has(MEDIA_PROCESS_PHOTO_QUEUE)) {
    await boss.createQueue(MEDIA_PROCESS_PHOTO_QUEUE, {
      retryLimit: 3,
      retryBackoff: true,
    });
    readySet.add(MEDIA_PROCESS_PHOTO_QUEUE);
  }

  let enqueued = 0;
  for (const job of jobs) {
    const id = await boss.send(MEDIA_PROCESS_PHOTO_QUEUE, job, {
      singletonKey: job.photoId,
    });
    if (id) {
      enqueued += 1;
    }
  }

  return enqueued;
}

export async function enqueueFaceIndexingJobs(
  jobs: MediaIndexFacesPayload[],
): Promise<number> {
  if (jobs.length === 0) {
    return 0;
  }

  const boss = await getStartedBoss();
  const readySet = globalForBoss.pgBossQueuesReady!;

  if (!readySet.has(MEDIA_INDEX_FACES_QUEUE)) {
    await boss.createQueue(MEDIA_INDEX_FACES_QUEUE, {
      retryLimit: 2,
      retryBackoff: true,
    });
    readySet.add(MEDIA_INDEX_FACES_QUEUE);
  }

  let enqueued = 0;
  for (const job of jobs) {
    const id = await boss.send(MEDIA_INDEX_FACES_QUEUE, job, {
      singletonKey: job.photoId,
    });
    if (id) {
      enqueued += 1;
    }
  }

  return enqueued;
}
