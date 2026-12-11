import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { hashAccessCode } from "@/lib/access-code";
import { prisma } from "@/lib/prisma";
import { getPlatformSettings } from "@/modules/settings";

export const createEventSchema = z
  .object({
    title: z.string().trim().min(3, "Título deve ter ao menos 3 caracteres").max(200),
    description: z.string().trim().max(3000).optional().nullable(),
    modality: z.string().trim().min(2, "Selecione a modalidade").max(60),
    eventDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Data do evento inválida (YYYY-MM-DD)"),
    locationCity: z.string().trim().min(2, "Informe a cidade").max(100),
    locationState: z
      .string()
      .trim()
      .length(2, "UF deve ter 2 letras")
      .toUpperCase(),
    organizerName: z.string().trim().max(160).optional().nullable(),
    defaultPhotoPriceCents: z
      .number()
      .int()
      .positive("Preço da foto deve ser maior que zero")
      .max(10_000_000),
    isPrivate: z.boolean().default(false),
    accessCode: z.string().trim().optional().nullable(),
    hasMinorsDeclared: z.boolean().default(false),
    allowFaceSearch: z.boolean().optional(),
    confirmedMinorsDeclaration: z.literal(true, {
      error: "É obrigatório confirmar a declaração sobre menores e autorização de imagem.",
    }),
  })
  .superRefine((data, ctx) => {
    if (data.isPrivate && (!data.accessCode || data.accessCode.length < 4)) {
      ctx.addIssue({
        code: "custom",
        path: ["accessCode"],
        message: "Eventos privados exigem código/senha com no mínimo 4 caracteres.",
      });
    }
    if (data.hasMinorsDeclared && !data.isPrivate) {
      ctx.addIssue({
        code: "custom",
        path: ["isPrivate"],
        message:
          "Eventos com menores de idade declarados não podem ser públicos no MVP; ative o modo privado com senha.",
      });
    }
  });

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().max(3000).optional().nullable(),
    modality: z.string().trim().min(2).max(60).optional(),
    eventDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    locationCity: z.string().trim().min(2).max(100).optional(),
    locationState: z.string().trim().length(2).toUpperCase().optional(),
    organizerName: z.string().trim().max(160).optional().nullable(),
    defaultPhotoPriceCents: z.number().int().positive().max(10_000_000).optional(),
    isPrivate: z.boolean().optional(),
    accessCode: z.string().trim().optional().nullable(),
    hasMinorsDeclared: z.boolean().optional(),
    allowFaceSearch: z.boolean().optional(),
    status: z.enum(["draft", "published", "archived"]).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.accessCode && data.accessCode.length < 4) {
      ctx.addIssue({
        code: "custom",
        path: ["accessCode"],
        message: "Código/senha deve ter no mínimo 4 caracteres.",
      });
    }
    if (data.hasMinorsDeclared === true && data.isPrivate === false) {
      ctx.addIssue({
        code: "custom",
        path: ["isPrivate"],
        message: "Eventos com menores declarados devem permanecer privados.",
      });
    }
  });

export const createAlbumSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do subálbum").max(120),
  sortOrder: z.number().int().min(0).max(100_000).optional(),
});

export const updateAlbumSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  sortOrder: z.number().int().min(0).max(100_000).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 120);
}

export class CatalogError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
  }
}

export async function listPhotographerEvents(photographerId: string) {
  return prisma.event.findMany({
    where: {
      photographerId,
      deletedAt: null,
    },
    orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }],
    include: {
      _count: {
        select: {
          albums: { where: { deletedAt: null } },
          photos: { where: { deletedAt: null } },
          uploadBatches: true,
        },
      },
    },
  });
}

export async function getPhotographerEventById(
  photographerId: string,
  eventId: string,
) {
  return prisma.event.findFirst({
    where: {
      id: eventId,
      photographerId,
      deletedAt: null,
    },
    include: {
      albums: {
        where: { deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          _count: {
            select: {
              photos: { where: { deletedAt: null } },
            },
          },
        },
      },
      uploadBatches: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      _count: {
        select: {
          photos: { where: { deletedAt: null } },
        },
      },
    },
  });
}

export async function createPhotographerEvent(params: {
  photographerId: string;
  userId: string;
  userEmail: string;
  ipAddress: string;
  userAgent: string | null;
  input: CreateEventInput;
}) {
  const { photographerId, userId, userEmail, ipAddress, userAgent, input } =
    params;

  const settings = await getPlatformSettings();
  const retentionDays = settings.retention_days_default;
  const declarationVersion =
    settings.active_terms_versions.event_minors_declaration;

  const eventDateObj = new Date(`${input.eventDate}T00:00:00.000Z`);
  const expiresAt = new Date(
    eventDateObj.getTime() + retentionDays * 24 * 60 * 60 * 1000,
  );

  const suffix = randomBytes(3).toString("hex");
  const baseSlug = slugify(input.title) || "evento";
  const slug = `${baseSlug}-${suffix}`;

  const accessCodeHash =
    input.isPrivate && input.accessCode
      ? hashAccessCode(input.accessCode)
      : null;

  const documentHash = createHash("sha256")
    .update(`event_minors_declaration:${declarationVersion}`)
    .digest("hex");

  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        photographerId,
        title: input.title,
        slug,
        description: input.description || null,
        modality: input.modality,
        eventDate: eventDateObj,
        locationCity: input.locationCity,
        locationState: input.locationState,
        organizerName: input.organizerName || null,
        defaultPhotoPriceCents: input.defaultPhotoPriceCents,
        isPrivate: input.isPrivate,
        accessCodeHash,
        allowSearchIndexing: !input.isPrivate,
        allowFaceSearch: input.allowFaceSearch ?? !input.hasMinorsDeclared,
        hasMinorsDeclared: input.hasMinorsDeclared,
        status: "draft",
        expiresAt,
      },
    });

    await tx.consentRecord.create({
      data: {
        userId,
        subjectEmail: userEmail,
        consentType: "event_minors_declaration",
        documentVersion: declarationVersion,
        documentHash,
        referenceEntityType: "event",
        referenceEntityId: event.id,
        ipAddress,
        userAgent,
      },
    });

    return event;
  });
}

export async function updatePhotographerEvent(params: {
  photographerId: string;
  eventId: string;
  input: UpdateEventInput;
}) {
  const { photographerId, eventId, input } = params;

  const existing = await prisma.event.findFirst({
    where: {
      id: eventId,
      photographerId,
      deletedAt: null,
    },
  });

  if (!existing) {
    throw new CatalogError("Evento não encontrado.", 404);
  }

  if (existing.status === "removed" && input.status) {
    throw new CatalogError(
      "Eventos removidos por moderação/LGPD não podem ser republicados.",
      403,
    );
  }

  const nextIsPrivate = input.isPrivate ?? existing.isPrivate;
  const nextHasMinors = input.hasMinorsDeclared ?? existing.hasMinorsDeclared;

  if (nextHasMinors && !nextIsPrivate) {
    throw new CatalogError(
      "Eventos com menores declarados devem permanecer no modo privado.",
      400,
    );
  }

  if (nextIsPrivate && !existing.accessCodeHash && !input.accessCode) {
    throw new CatalogError(
      "Informe uma senha de acesso para tornar este evento privado.",
      400,
    );
  }

  const updateData: Record<string, unknown> = {};

  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.modality !== undefined) updateData.modality = input.modality;
  if (input.eventDate !== undefined) {
    updateData.eventDate = new Date(`${input.eventDate}T00:00:00.000Z`);
  }
  if (input.locationCity !== undefined) updateData.locationCity = input.locationCity;
  if (input.locationState !== undefined) updateData.locationState = input.locationState;
  if (input.organizerName !== undefined) updateData.organizerName = input.organizerName;
  if (input.defaultPhotoPriceCents !== undefined) {
    updateData.defaultPhotoPriceCents = input.defaultPhotoPriceCents;
  }
  if (input.hasMinorsDeclared !== undefined) {
    updateData.hasMinorsDeclared = input.hasMinorsDeclared;
  }
  if (input.allowFaceSearch !== undefined) {
    updateData.allowFaceSearch = input.allowFaceSearch;
  }

  if (input.isPrivate !== undefined) {
    updateData.isPrivate = input.isPrivate;
    updateData.allowSearchIndexing = !input.isPrivate;
    if (!input.isPrivate) {
      updateData.accessCodeHash = null;
      updateData.accessCodeVersion = { increment: 1 };
    }
  }

  if (input.accessCode) {
    updateData.accessCodeHash = hashAccessCode(input.accessCode);
    updateData.accessCodeVersion = { increment: 1 };
  }

  if (input.status !== undefined) {
    updateData.status = input.status;
    if (input.status === "published" && !existing.publishedAt) {
      updateData.publishedAt = new Date();
    }
  }

  return prisma.event.update({
    where: { id: existing.id },
    data: updateData,
  });
}

export async function createAlbum(params: {
  photographerId: string;
  eventId: string;
  name: string;
  sortOrder?: number;
}) {
  const event = await prisma.event.findFirst({
    where: {
      id: params.eventId,
      photographerId: params.photographerId,
      deletedAt: null,
    },
  });

  if (!event) {
    throw new CatalogError("Evento não encontrado.", 404);
  }

  let nextSortOrder = params.sortOrder;
  if (nextSortOrder === undefined) {
    const last = await prisma.album.findFirst({
      where: { eventId: event.id, deletedAt: null },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    nextSortOrder = (last?.sortOrder ?? -1) + 1;
  }

  return prisma.album.create({
    data: {
      eventId: event.id,
      photographerId: params.photographerId,
      name: params.name,
      sortOrder: nextSortOrder,
    },
  });
}

export async function updateAlbum(params: {
  photographerId: string;
  eventId: string;
  albumId: string;
  name?: string;
  sortOrder?: number;
}) {
  const album = await prisma.album.findFirst({
    where: {
      id: params.albumId,
      eventId: params.eventId,
      photographerId: params.photographerId,
      deletedAt: null,
    },
  });

  if (!album) {
    throw new CatalogError("Subálbum não encontrado.", 404);
  }

  return prisma.album.update({
    where: { id: album.id },
    data: {
      ...(params.name !== undefined ? { name: params.name } : {}),
      ...(params.sortOrder !== undefined ? { sortOrder: params.sortOrder } : {}),
    },
  });
}

export async function deleteAlbum(params: {
  photographerId: string;
  eventId: string;
  albumId: string;
}) {
  const album = await prisma.album.findFirst({
    where: {
      id: params.albumId,
      eventId: params.eventId,
      photographerId: params.photographerId,
      deletedAt: null,
    },
  });

  if (!album) {
    throw new CatalogError("Subálbum não encontrado.", 404);
  }

  await prisma.$transaction(async (tx) => {
    await tx.photo.updateMany({
      where: { albumId: album.id },
      data: { albumId: null },
    });

    await tx.album.update({
      where: { id: album.id },
      data: { deletedAt: new Date() },
    });
  });
}

export {
  getPublicEventBySlug,
  listPublishedEventLocations,
  listPublishedPublicEvents,
  listPublicEventPhotos,
  type PublicEventSummary,
  type PublicPhotoItem,
  type PublishedEventFiltersMeta,
  type TimeBucketOption,
} from "./public";
