import { prisma } from "@/lib/prisma";
import { getPublicPreviewUrl } from "@/lib/storage";

export interface PublicEventSummary {
  id: string;
  title: string;
  slug: string;
  modality: string;
  eventDate: string;
  locationCity: string;
  locationState: string;
  defaultPhotoPriceCents: number;
  photographerName: string;
  photoCount: number;
  coverUrl: string | null;
}

export interface PublishedEventFiltersMeta {
  cities: Array<{ city: string; state: string }>;
  modalities: string[];
  datesByCity: Record<string, string[]>;
}

export interface TimeBucketOption {
  id: string; // "HH:MM-HH:MM" no fuso America/Sao_Paulo
  label: string;
  count: number;
}

export interface PublicPhotoItem {
  id: string;
  albumId: string | null;
  thumbUrl: string | null;
  previewUrl: string | null;
  width: number;
  height: number;
  dominantColor: string;
  capturedAt: string | null;
  priceCents: number;
}

const SAO_PAULO_TZ = "America/Sao_Paulo";

function getSaoPauloHourMinute(date: Date): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: SAO_PAULO_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return { hour: hour === 24 ? 0 : hour, minute };
}

function formatBucketId(date: Date): string {
  const { hour, minute } = getSaoPauloHourMinute(date);
  const startMin = minute < 30 ? 0 : 30;
  const endTotalMin = hour * 60 + startMin + 30;
  const endHour = Math.floor(endTotalMin / 60) % 24;
  const endMin = endTotalMin % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hour)}:${pad(startMin)}-${pad(endHour)}:${pad(endMin)}`;
}

export async function listPublishedPublicEvents(
  params?: string | { query?: string; modality?: string; city?: string; date?: string },
): Promise<PublicEventSummary[]> {
  const query = typeof params === "string" ? params : params?.query;
  const modality = typeof params === "string" ? undefined : params?.modality;
  const city = typeof params === "string" ? undefined : params?.city;
  const date = typeof params === "string" ? undefined : params?.date;

  const trimmed = query?.trim();
  const trimmedModality = modality?.trim();
  const trimmedCity = city?.trim();
  const parsedDate =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00.000Z`) : null;

  const events = await prisma.event.findMany({
    where: {
      status: "published",
      isPrivate: false,
      deletedAt: null,
      photographer: { status: "active" },
      ...(trimmed
        ? {
            OR: [
              { title: { contains: trimmed, mode: "insensitive" } },
              { modality: { contains: trimmed, mode: "insensitive" } },
              { locationCity: { contains: trimmed, mode: "insensitive" } },
              { description: { contains: trimmed, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(trimmedModality
        ? { modality: { equals: trimmedModality, mode: "insensitive" } }
        : {}),
      ...(trimmedCity
        ? { locationCity: { contains: trimmedCity, mode: "insensitive" } }
        : {}),
      ...(parsedDate ? { eventDate: parsedDate } : {}),
    },
    orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }],
    take: 30,
    include: {
      photographer: {
        select: { displayName: true },
      },
      photos: {
        where: { status: "ready", deletedAt: null },
        orderBy: [{ capturedAt: "asc" }, { createdAt: "asc" }],
        take: 1,
        select: { thumbKey: true },
      },
      _count: {
        select: {
          photos: { where: { status: "ready", deletedAt: null } },
        },
      },
    },
  });

  return events.map((ev) => ({
    id: ev.id,
    title: ev.title,
    slug: ev.slug,
    modality: ev.modality,
    eventDate: ev.eventDate.toISOString(),
    locationCity: ev.locationCity,
    locationState: ev.locationState,
    defaultPhotoPriceCents: ev.defaultPhotoPriceCents,
    photographerName: ev.photographer.displayName,
    photoCount: ev._count.photos,
    coverUrl: getPublicPreviewUrl(ev.photos[0]?.thumbKey),
  }));
}

export async function listPublishedEventLocations(): Promise<PublishedEventFiltersMeta> {
  const rows = await prisma.event.findMany({
    where: {
      status: "published",
      isPrivate: false,
      deletedAt: null,
      photographer: { status: "active" },
    },
    orderBy: [{ eventDate: "desc" }],
    select: {
      locationCity: true,
      locationState: true,
      modality: true,
      eventDate: true,
    },
  });

  const cityMap = new Map<string, string>();
  const modalitySet = new Set<string>();
  const datesMap = new Map<string, Set<string>>();

  for (const row of rows) {
    const city = row.locationCity.trim();
    const modality = row.modality.trim();
    if (modality) {
      modalitySet.add(modality);
    }
    if (!city) continue;

    if (!cityMap.has(city)) {
      cityMap.set(city, row.locationState.trim());
    }

    const isoDate = row.eventDate.toISOString().slice(0, 10);
    let dateSet = datesMap.get(city);
    if (!dateSet) {
      dateSet = new Set<string>();
      datesMap.set(city, dateSet);
    }
    dateSet.add(isoDate);
  }

  const cities = Array.from(cityMap.entries())
    .map(([city, state]) => ({ city, state }))
    .sort((a, b) => a.city.localeCompare(b.city, "pt-BR"));

  const modalities = Array.from(modalitySet).sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );

  const datesByCity: Record<string, string[]> = {};
  for (const [city, dateSet] of datesMap.entries()) {
    datesByCity[city] = Array.from(dateSet).sort((a, b) => b.localeCompare(a));
  }

  return { cities, modalities, datesByCity };
}

export async function getPublicEventBySlug(slug: string) {
  const event = await prisma.event.findFirst({
    where: {
      slug,
      status: "published",
      deletedAt: null,
      photographer: { status: "active" },
    },
    include: {
      photographer: {
        select: { id: true, displayName: true, slug: true },
      },
      albums: {
        where: { deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          _count: {
            select: {
              photos: { where: { status: "ready", deletedAt: null } },
            },
          },
        },
      },
      photos: {
        where: { status: "ready", deletedAt: null },
        orderBy: [{ capturedAt: "asc" }, { createdAt: "asc" }],
        take: 1,
        select: { previewKey: true, thumbKey: true },
      },
      _count: {
        select: {
          photos: { where: { status: "ready", deletedAt: null } },
        },
      },
    },
  });

  if (!event) {
    return null;
  }

  const capturedDates = await prisma.photo.findMany({
    where: {
      eventId: event.id,
      status: "ready",
      deletedAt: null,
      capturedAt: { not: null },
    },
    select: { capturedAt: true },
  });

  const bucketCounts = new Map<string, number>();
  for (const row of capturedDates) {
    if (!row.capturedAt) continue;
    const id = formatBucketId(row.capturedAt);
    bucketCounts.set(id, (bucketCounts.get(id) ?? 0) + 1);
  }

  const timeBuckets: TimeBucketOption[] = Array.from(bucketCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, count]) => ({
      id,
      label: id.replace("-", " – "),
      count,
    }));

  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    description: event.description,
    modality: event.modality,
    eventDate: event.eventDate.toISOString(),
    locationCity: event.locationCity,
    locationState: event.locationState,
    organizerName: event.organizerName,
    defaultPhotoPriceCents: event.defaultPhotoPriceCents,
    isPrivate: event.isPrivate,
    accessCodeHash: event.accessCodeHash,
    accessCodeVersion: event.accessCodeVersion,
    allowSearchIndexing: event.allowSearchIndexing,
    allowFaceSearch: event.allowFaceSearch,
    photographer: event.photographer,
    coverUrl: getPublicPreviewUrl(
      event.photos[0]?.previewKey ?? event.photos[0]?.thumbKey,
    ),
    totalReadyPhotos: event._count.photos,
    albums: event.albums.map((a) => ({
      id: a.id,
      name: a.name,
      photoCount: a._count.photos,
    })),
    timeBuckets,
  };
}

interface PhotoCursorPayload {
  sortTime: string;
  id: string;
}

function encodeCursor(payload: PhotoCursorPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeCursor(cursor: string | undefined): PhotoCursorPayload | null {
  if (!cursor) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as PhotoCursorPayload;
    if (!parsed.sortTime || !parsed.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function listPublicEventPhotos(params: {
  eventId: string;
  defaultPhotoPriceCents: number;
  albumId?: string;
  timeBucket?: string;
  photoIds?: string[];
  cursor?: string;
  limit?: number;
}): Promise<{ items: PublicPhotoItem[]; nextCursor: string | null }> {
  if (params.photoIds && params.photoIds.length === 0) {
    return { items: [], nextCursor: null };
  }

  const safeLimit = Math.max(1, Math.min(60, params.limit ?? 60));
  const decodedCursor = decodeCursor(params.cursor);

  const photos = await prisma.photo.findMany({
    where: {
      eventId: params.eventId,
      status: "ready",
      deletedAt: null,
      ...(params.albumId ? { albumId: params.albumId } : {}),
      ...(params.photoIds ? { id: { in: params.photoIds } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      albumId: true,
      thumbKey: true,
      previewKey: true,
      width: true,
      height: true,
      dominantColor: true,
      capturedAt: true,
      createdAt: true,
      priceCents: true,
    },
  });

  // Ordenar por capturedAt DESC (fallback createdAt DESC), id DESC de forma estável
  const sorted = photos
    .filter((p) => {
      if (!params.timeBucket) return true;
      if (!p.capturedAt) return false;
      return formatBucketId(p.capturedAt) === params.timeBucket;
    })
    .map((p) => ({
      ...p,
      sortTimeMs: (p.capturedAt ?? p.createdAt).getTime(),
    }))
    .sort((a, b) => {
      if (b.sortTimeMs !== a.sortTimeMs) return b.sortTimeMs - a.sortTimeMs;
      return b.id.localeCompare(a.id);
    });

  const startIndex = decodedCursor
    ? sorted.findIndex((p) => {
        const cursorMs = Number(decodedCursor.sortTime);
        if (p.sortTimeMs < cursorMs) return true;
        if (p.sortTimeMs === cursorMs && p.id.localeCompare(decodedCursor.id) < 0)
          return true;
        return false;
      })
    : 0;

  const slice =
    startIndex === -1 ? [] : sorted.slice(startIndex, startIndex + safeLimit);

  const last = slice[slice.length - 1];
  const hasMore =
    startIndex !== -1 && startIndex + slice.length < sorted.length;

  return {
    items: slice.map((p) => ({
      id: p.id,
      albumId: p.albumId,
      thumbUrl: getPublicPreviewUrl(p.thumbKey),
      previewUrl: getPublicPreviewUrl(p.previewKey),
      width: p.width ?? 1200,
      height: p.height ?? 900,
      dominantColor: p.dominantColor ?? "#e2e8f0",
      capturedAt: p.capturedAt ? p.capturedAt.toISOString() : null,
      priceCents: p.priceCents ?? params.defaultPhotoPriceCents,
    })),
    nextCursor:
      hasMore && last
        ? encodeCursor({
            sortTime: String(last.sortTimeMs),
            id: last.id,
          })
        : null,
  };
}
