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
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link href="/fotografo" className="text-sm underline">
            ← Voltar para Área do Fotógrafo
          </Link>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <h1 className="text-2xl font-bold">{event.title}</h1>
            <Badge variant={event.status === "published" ? "success" : "secondary"}>
              {event.status}
            </Badge>
            {event.isPrivate && <Badge variant="warning">Privado</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            {event.locationCity}/{event.locationState} ·{" "}
            {new Date(event.eventDate).toLocaleDateString("pt-BR", {
              timeZone: "UTC",
            })}{" "}
            · {event._count.photos} fotos registradas · Retenção até{" "}
            {new Date(event.expiresAt).toLocaleDateString("pt-BR")}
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
  );
}
