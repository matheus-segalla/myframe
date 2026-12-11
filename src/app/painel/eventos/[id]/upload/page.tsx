import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EventManager } from "@/components/event-manager";
import { PhotographerHeader } from "@/components/photographer-header";
import { Badge } from "@/components/ui/badge";
import { isStorageConfigured } from "@/lib/storage";
import { getSessionPhotographer } from "@/modules/auth";
import { getPhotographerEventById } from "@/modules/catalog";

export const dynamic = "force-dynamic";

export default async function PainelEventoUploadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile } = await getSessionPhotographer();
  const { id } = await params;

  const event = await getPhotographerEventById(profile.id, id);
  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PhotographerHeader activeRoute="upload" />

      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <Link
            href={`/painel/eventos/${event.id}`}
            className="inline-flex min-h-10 items-center gap-1.5 text-xs text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para {event.title}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
              Upload em Lote — {event.title}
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
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Envio direto em lote com hash SHA-256 sob demanda, progresso
            agregado e retomada automática de falhos.
          </p>
        </div>

        <EventManager
          initialTab="upload"
          storageConfigured={isStorageConfigured()}
          event={{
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
