import Link from "next/link";
import { notFound } from "next/navigation";
import { EventManager } from "@/components/event-manager";
import { Badge } from "@/components/ui/badge";
import { isStorageConfigured } from "@/lib/storage";
import { getSessionPhotographer } from "@/modules/auth";
import { getPhotographerEventById } from "@/modules/catalog";

export const dynamic = "force-dynamic";

export default async function PhotographerEventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { profile } = await getSessionPhotographer();
  const { eventId } = await params;

  const event = await getPhotographerEventById(profile.id, eventId);
  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Link
              href="/fotografo"
              className="inline-flex min-h-10 items-center text-xs text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
            >
              ← Voltar para Área do Fotógrafo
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
                {event._count.photos} fotos registradas
              </span>{" "}
              · Retenção até{" "}
              <span className="font-mono tabular-nums">
                {new Date(event.expiresAt).toLocaleDateString("pt-BR")}
              </span>
            </p>
          </div>
        </div>

        <EventManager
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
            allowFaceSearch: event.allowFaceSearch,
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
