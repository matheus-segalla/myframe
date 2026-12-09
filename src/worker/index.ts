import "@/lib/load-env";
import { PgBoss } from "pg-boss";

const SYSTEM_PING_QUEUE = "system.ping";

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

  await boss.work<{ source?: string }>(
    SYSTEM_PING_QUEUE,
    { pollingIntervalSeconds: 5 },
    async (jobs) => {
      for (const job of jobs) {
        console.log(`[worker] Job recebido (${SYSTEM_PING_QUEUE}):`, job.id, job.data);
      }
    },
  );

  console.log(`[worker] Pronto e aguardando jobs em '${SYSTEM_PING_QUEUE}' (Etapa 1.1).`);
  console.log(
    "[worker] DICA NEON FREE: Encerre este processo com Ctrl+C quando terminar de testar jobs para permitir que o banco hiberne.",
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
