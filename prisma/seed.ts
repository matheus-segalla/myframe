import "@/lib/load-env";
import { statSync } from "node:fs";
import path from "node:path";
import { auth } from "@/modules/auth/auth";
import { sha256Hex } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PLATFORM_SETTINGS } from "@/modules/settings";
import { DEMO_PHOTOS, ensureDemoImagesGenerated } from "./demo-assets";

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

async function seedDemoCatalog() {
  if (process.env.SEED_DEMO === "false") {
    console.log("[seed] SEED_DEMO=false; pulando catálogo visual de demonstração.");
    return;
  }

  const publicDir = path.join(process.cwd(), "public");
  await ensureDemoImagesGenerated(publicDir);
  console.log(`[seed] Imagens de demonstração garantidas em ${path.join(publicDir, "demo")}`);

  const photographerEmail = "fotografo@myframe.local";
  const photographerPassword = "Fotografo123!ChangeMe";
  const photographerName = "Lucas Silva Fotografia";

  let user = await prisma.user.findUnique({
    where: { email: photographerEmail },
  });

  if (!user) {
    await auth.api.signUpEmail({
      body: {
        email: photographerEmail,
        password: photographerPassword,
        name: photographerName,
      },
    });
    user = await prisma.user.findUniqueOrThrow({
      where: { email: photographerEmail },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      role: "photographer",
      emailVerified: true,
    },
  });

  const profile = await prisma.photographerProfile.upsert({
    where: { userId: user.id },
    update: {
      displayName: photographerName,
      status: "active",
      city: "São Paulo",
      state: "SP",
      mpUserId: "mock-mp-seller-demo",
    },
    create: {
      userId: user.id,
      displayName: photographerName,
      slug: "lucas-silva-demo",
      bio: "Cobertura de corridas de rua, ciclismo e esportes amadores em SP.",
      city: "São Paulo",
      state: "SP",
      instagramHandle: "@lucassilvafoto",
      commissionRateBps: 1000,
      status: "active",
      mpUserId: "mock-mp-seller-demo",
    },
  });

  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  const now = new Date();

  const demoEvents = [
    {
      slug: "meia-maratona-sp-demo",
      title: "Meia Maratona de São Paulo — Demo",
      description:
        "Evento de demonstração com prévias locais em alta definição, filtros por subálbum e faixa de horário.",
      modality: "Maratona",
      eventDate: new Date("2026-12-06T00:00:00.000Z"),
      locationCity: "São Paulo",
      locationState: "SP",
      organizerName: "Circuito Paulista Demo",
      defaultPhotoPriceCents: 2490,
      albums: [
        { slug: "largada-km-5", name: "Largada & Km 5", sortOrder: 1 },
        { slug: "chegada-podio", name: "Chegada & Pódio", sortOrder: 2 },
      ],
    },
    {
      slug: "copa-arena-mtb-demo",
      title: "Copa Arena MTB Serra — Demo",
      description:
        "Cobertura demonstrativa de Mountain Bike com fotos em trilha, subida e sprint final.",
      modality: "MTB",
      eventDate: new Date("2026-12-07T00:00:00.000Z"),
      locationCity: "Campos do Jordão",
      locationState: "SP",
      organizerName: "Arena MTB",
      defaultPhotoPriceCents: 2990,
      albums: [
        { slug: "trilha-subida", name: "Trilha & Subida", sortOrder: 1 },
        { slug: "sprint-final-mtb", name: "Sprint Final", sortOrder: 2 },
      ],
    },
  ];

  const albumIdByKey = new Map<string, string>();
  const eventIdBySlug = new Map<string, string>();

  for (const evDef of demoEvents) {
    const ev = await prisma.event.upsert({
      where: { slug: evDef.slug },
      update: {
        title: evDef.title,
        description: evDef.description,
        modality: evDef.modality,
        eventDate: evDef.eventDate,
        locationCity: evDef.locationCity,
        locationState: evDef.locationState,
        organizerName: evDef.organizerName,
        defaultPhotoPriceCents: evDef.defaultPhotoPriceCents,
        status: "published",
        publishedAt: now,
        expiresAt,
        deletedAt: null,
      },
      create: {
        photographerId: profile.id,
        title: evDef.title,
        slug: evDef.slug,
        description: evDef.description,
        modality: evDef.modality,
        eventDate: evDef.eventDate,
        locationCity: evDef.locationCity,
        locationState: evDef.locationState,
        organizerName: evDef.organizerName,
        defaultPhotoPriceCents: evDef.defaultPhotoPriceCents,
        isPrivate: false,
        allowSearchIndexing: true,
        hasMinorsDeclared: false,
        status: "published",
        publishedAt: now,
        expiresAt,
      },
    });

    eventIdBySlug.set(evDef.slug, ev.id);

    for (const albDef of evDef.albums) {
      const existingAlbum = await prisma.album.findFirst({
        where: { eventId: ev.id, name: albDef.name, deletedAt: null },
      });

      const album = existingAlbum
        ? await prisma.album.update({
            where: { id: existingAlbum.id },
            data: { sortOrder: albDef.sortOrder },
          })
        : await prisma.album.create({
            data: {
              eventId: ev.id,
              photographerId: profile.id,
              name: albDef.name,
              sortOrder: albDef.sortOrder,
            },
          });

      albumIdByKey.set(`${evDef.slug}:${albDef.slug}`, album.id);
    }
  }

  for (const spec of DEMO_PHOTOS) {
    const eventId = eventIdBySlug.get(spec.eventSlug);
    const albumId = albumIdByKey.get(`${spec.eventSlug}:${spec.albumSlug}`) ?? null;
    if (!eventId) continue;

    const originalFullPath = path.join(publicDir, spec.originalKey);
    const sizeBytes = BigInt(statSync(originalFullPath).size);
    const fileHash = sha256Hex(`myframe-demo-photo-${spec.code}`);

    const existingPhoto = await prisma.photo.findFirst({
      where: {
        eventId,
        fileHash,
        deletedAt: null,
      },
    });

    if (existingPhoto) {
      await prisma.photo.update({
        where: { id: existingPhoto.id },
        data: {
          albumId,
          thumbKey: spec.thumbKey,
          previewKey: spec.previewKey,
          originalKey: spec.originalKey,
          width: spec.width,
          height: spec.height,
          dominantColor: spec.bgEnd,
          capturedAt: new Date(spec.capturedAtIso),
          status: "ready",
          storageExpiresAt: expiresAt,
        },
      });
    } else {
      await prisma.photo.create({
        data: {
          eventId,
          albumId,
          photographerId: profile.id,
          fileHash,
          originalFilename: `demo-${spec.code}.jpg`,
          originalKey: spec.originalKey,
          originalSizeBytes: sizeBytes,
          previewKey: spec.previewKey,
          thumbKey: spec.thumbKey,
          width: spec.width,
          height: spec.height,
          dominantColor: spec.bgEnd,
          capturedAt: new Date(spec.capturedAtIso),
          status: "ready",
          storageExpiresAt: expiresAt,
        },
      });
    }
  }

  console.log(
    `[seed] Catálogo demo garantido: ${demoEvents.length} eventos e ${DEMO_PHOTOS.length} fotos prontas (fotógrafo: ${photographerEmail} / ${photographerPassword})`,
  );
}

async function main() {
  console.log("[seed] Iniciando seed local...");
  await seedPlatformSettings();
  await seedAdminUser();
  await seedDemoCatalog();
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
