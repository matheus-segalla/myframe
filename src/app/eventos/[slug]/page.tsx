import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Camera, MapPin } from "lucide-react";
import { EventGallery } from "@/components/event-gallery";
import { PrivateEventGate } from "@/components/private-event-gate";
import { PublicHeader } from "@/components/public-header";
import { Badge } from "@/components/ui/badge";
import {
  getPrivateEventCookieName,
  verifyPrivateEventCookieValue,
} from "@/lib/private-event-cookie";
import { getServerSession } from "@/modules/auth";
import { getPublicEventBySlug } from "@/modules/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    return {
      title: "Evento não encontrado — MYFRAME",
    };
  }

  const shouldNoIndex = event.isPrivate || !event.allowSearchIndexing;

  return {
    title: `${event.title} — Fotos por ${event.photographer.displayName} | MYFRAME`,
    description:
      event.description ||
      `Encontre e compre suas fotos do evento ${event.title} em ${event.locationCity}/${event.locationState}.`,
    ...(shouldNoIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {
          openGraph: {
            title: `${event.title} — Fotos Oficiais`,
            description: `Fotografias por ${event.photographer.displayName} (${event.locationCity}/${event.locationState}).`,
            type: "website",
          },
        }),
  };
}

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [event, session] = await Promise.all([
    getPublicEventBySlug(slug),
    getServerSession(),
  ]);

  if (!event) {
    notFound();
  }

  const isAdmin = session?.user.role === "admin";

  if (event.isPrivate && !isAdmin) {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(getPrivateEventCookieName(event.id))?.value;
    const unlocked = verifyPrivateEventCookieValue({
      cookieValue: cookieVal,
      eventId: event.id,
      expectedAccessCodeVersion: event.accessCodeVersion,
    });

    if (!unlocked) {
      return <PrivateEventGate slug={event.slug} eventTitle={event.title} />;
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader activeRoute="events" />

      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-[1360px] space-y-3 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <Link
              href="/eventos"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg transition-colors duration-150 ease-out hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Todos os eventos
            </Link>
            {event.isPrivate && <Badge variant="warning">Galeria privada</Badge>}
          </div>

          <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {event.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Camera className="h-4 w-4 text-primary" />
              {event.photographer.displayName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {event.locationCity}/{event.locationState}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <CalendarDays className="h-4 w-4" />
              {new Date(event.eventDate).toLocaleDateString("pt-BR", {
                timeZone: "UTC",
              })}
            </span>
            <Badge variant="outline" className="font-mono tabular-nums">
              {event.totalReadyPhotos}{" "}
              {event.totalReadyPhotos === 1 ? "foto" : "fotos"}
            </Badge>
          </div>

          {event.description && (
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {event.description}
            </p>
          )}
        </div>
      </header>

      <EventGallery
        event={{
          id: event.id,
          slug: event.slug,
          title: event.title,
          photographerId: event.photographer.id,
          photographerName: event.photographer.displayName,
          totalReadyPhotos: event.totalReadyPhotos,
          allowFaceSearch: event.allowFaceSearch,
          albums: event.albums,
          timeBuckets: event.timeBuckets,
        }}
      />
    </div>
  );
}
