import "@/lib/load-env";
import { auth } from "@/modules/auth/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PLATFORM_SETTINGS } from "@/modules/settings";

async function seedPlatformSettings() {
  const entries: Array<{
    key: string;
    valueJson: unknown;
    description: string;
  }> = [
    {
      key: "retention_days_default",
      valueJson: DEFAULT_PLATFORM_SETTINGS.retention_days_default,
      description: "Prazo configurável (dias) após o evento para retenção de originais não vendidos.",
    },
    {
      key: "sold_retention_grace_days",
      valueJson: DEFAULT_PLATFORM_SETTINGS.sold_retention_grace_days,
      description: "Prazo mínimo (dias) após a última compra para manter o original de foto vendida.",
    },
    {
      key: "download_grant_expiry_days",
      valueJson: DEFAULT_PLATFORM_SETTINGS.download_grant_expiry_days,
      description: "Validade configurável (dias) do link mágico de download pós-pagamento.",
    },
    {
      key: "download_max_attempts",
      valueJson: DEFAULT_PLATFORM_SETTINGS.download_max_attempts,
      description: "Limite máximo de emissões de Presigned GET URL por foto comprada.",
    },
    {
      key: "batch_polling_interval_ms",
      valueJson: DEFAULT_PLATFORM_SETTINGS.batch_polling_interval_ms,
      description: "Intervalo padrão de polling do status do lote de upload (ms).",
    },
    {
      key: "original_metadata_policy",
      valueJson: DEFAULT_PLATFORM_SETTINGS.original_metadata_policy,
      description: "Política de metadados EXIF/GPS para originais entregues (preserve_original | strip_gps | strip_all_exif).",
    },
    {
      key: "takedown_sold_original_policy",
      valueJson: DEFAULT_PLATFORM_SETTINGS.takedown_sold_original_policy,
      description: "Comportamento do original e grant já vendido em takedown não-judicial/não-menor.",
    },
    {
      key: "private_event_cookie_ttl_hours",
      valueJson: DEFAULT_PLATFORM_SETTINGS.private_event_cookie_ttl_hours,
      description: "Tempo de vida (horas) do cookie assinado para galerias privadas.",
    },
    {
      key: "active_terms_versions",
      valueJson: DEFAULT_PLATFORM_SETTINGS.active_terms_versions,
      description: "Versões ativas de documentos legais (sujeitas à validação jurídica pré-Go-Live).",
    },
  ];

  for (const item of entries) {
    await prisma.platformSetting.upsert({
      where: { key: item.key },
      update: {
        description: item.description,
      },
      create: {
        key: item.key,
        valueJson: item.valueJson as object,
        description: item.description,
      },
    });
  }
}

async function seedAdminUser() {
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@myframe.local").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin123!ChangeMe";
  const name = process.env.SEED_ADMIN_NAME || "Administrador MyFrame";

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (!existing) {
    await auth.api.signUpEmail({
      body: {
        email,
        password,
        name,
      },
    });
  }

  await prisma.user.update({
    where: { email },
    data: {
      role: "admin",
      emailVerified: true,
    },
  });

  console.log(`[seed] Admin garantido: ${email}`);
}

async function main() {
  console.log("[seed] Iniciando seed local...");
  await seedPlatformSettings();
  await seedAdminUser();
  console.log("[seed] Concluído com sucesso.");
}

main()
  .catch((error) => {
    console.error("[seed] Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
