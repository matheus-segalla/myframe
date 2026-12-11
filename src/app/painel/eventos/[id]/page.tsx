import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, UploadCloud } from "lucide-react";
import { EventManager } from "@/components/event-manager";
import { PhotographerHeader } from "@/components/photographer-header";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { isStorageConfigured } from "@/lib/storage";
import { getSessionPhotographerOrAdmin } from "@/modules/auth";
import { getPhotographerEventById } from "@/modules/catalog";

export const dynamic = "force-dynamic";

export default async function PainelEventoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile, isAdminGlobalView } = await getSessionPhotographerOrAdmin();
  const { id } = await params;

  let targetPhotographerId = profile?.id;
  if (isAdminGlobalView) {
    const anyEvent = await prisma.event.findFirst({
      where: { id, deletedAt: null },
      select: { photographerId: true },
    });
    if (!anyEvent) {
      notFound();
    }
    targetPhotographerId = anyEvent.photographerId;
  }

  if (!targetPhotographerId) {
    notFound();
  }

  const event = await getPhotographerEventById(targetPhotographerId, id);
  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PhotographerHeader activeRoute="events" />

      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <Link
              href="/painel/eventos"
              className="inline-flex min-h-10 items-center gap-1.5 text-xs text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar para Gerenciamento de Eventos
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
                {event.title}
              </h1>
              <Badge
                variant={
                  event.status === "published"
                    ? "success"
                    : event.status === "archived"
                      ? "warning"
                      : event.status === "removed"
                        ? "destructive"
                        : "secondary"
                }
              >
                {event.status === "published"
                  ? "Publicado"
                  : event.status === "archived"
                    ? "Arquivado"
                    : event.status === "removed"
                      ? "Removido"
                      : "Rascunho"}
              </Badge>
              {event.isPrivate && <Badge variant="warning">Privado</Badge>}
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {event.locationCity}/{event.locationState} ·{" "}
              <span className="font-mono tabular-nums">
                {new Date(event.eventDate).toLocaleDateString("pt-BR", {
                  timeZone: "UTC",
                })}
              </span>{" "}
              ·{" "}
              <span className="font-mono tabular-nums">
                {event._count.photos} fotos
              </span>{" "}
              · Retenção até{" "}
              <span className="font-mono tabular-nums">
                {new Date(event.expiresAt).toLocaleDateString("pt-BR")}
              </span>
            </p>
          </div>

          <Link
            href={`/painel/eventos/${event.id}/upload`}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 sm:h-10 sm:w-auto"
          >
            <UploadCloud className="h-4 w-4" />
            Upload em lote
          </Link>
        </div>

        <EventManager
          initialTab="albums"
          storageConfigured={isStorageConfigured()}
          event={{
            id: event.id,
            title: event.title,
            slug: event.slug,
            description: event.description,
            eventDate: event.eventDate.toISOString(),
            locationCity: event.locationCity,
            locationState: event.locationState,
            organizerName: event.organizerName,
            defaultPhotoPriceCents: event.defaultPhotoPriceCents,
            isPrivate: event.isPrivate,
            hasMinorsDeclared: event.hasMinorsDeclared,
            status: event.status,
            expiresAt: event.expiresAt.toISOString(),
            totalPhotos: event._count.photos,
            albums: event.albums.map((a) => ({
              id: a.id,
              name: a.name,
              sortOrder: a.sortOrder,
              photoCount: a._count.photos,
            })),
            uploadBatches: event.uploadBatches.map((b) => ({
              id: b.id,
              albumId: b.albumId,
              totalFiles: b.totalFiles,
              uploadedFiles: b.uploadedFiles,
              processedFiles: b.processedFiles,
              failedFiles: b.failedFiles,
              status: b.status,
              createdAt: b.createdAt.toISOString(),
            })),
          }}
        />
      </main>
    </div>
  );
}
