import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { checkStorageHealth } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  let databaseOk = false;
  let databaseError: string | undefined;

  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseOk = true;
  } catch (err) {
    databaseError = err instanceof Error ? err.message : "Falha ao conectar no PostgreSQL";
  }

  const storage = await checkStorageHealth();
  const allHealthy = databaseOk && (storage.configured ? storage.ok : true);

  return NextResponse.json(
    {
      status: allHealthy ? "ok" : "degraded",
      environment: env.APP_ENV,
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          ok: databaseOk,
          error: databaseError,
        },
        storage,
      },
    },
    { status: allHealthy ? 200 : 503 },
  );
}
