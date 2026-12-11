import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  MapPin,
  ScanFace,
} from "lucide-react";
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

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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

      {/* Hero de Capa Cinematográfica */}
      <header className="relative overflow-hidden border-b border-zinc-800 bg-[#09090b] text-white">
        {event.coverUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={event.coverUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-40 blur-[2px]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/70 to-[#09090b]/45" />
          </>
        )}

        <div className="relative mx-auto flex min-h-[240px] max-w-[1360px] flex-col justify-between gap-6 px-4 py-6 sm:min-h-[300px] sm:px-6 sm:py-10">
          {/* Topo: voltar + selos */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link
              href="/eventos"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 font-medium text-zinc-200 backdrop-blur-xs transition-colors duration-150 ease-out hover:border-white/30 hover:bg-black/55 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Todos os eventos
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {event.isPrivate && (
                <Badge variant="warning">Galeria privada</Badge>
              )}
              {event.allowFaceSearch && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6d5bf5]/40 bg-[#5844ed]/25 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
                  <ScanFace className="h-3.5 w-3.5 text-[#a78bfa]" />
                  Busca por selfie disponível
                </span>
              )}
            </div>
          </div>

          {/* Conteúdo principal da capa */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <h1 className="font-serif text-2xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-[42px]">
                {event.title}
              </h1>

              {event.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
                  {event.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-zinc-300 sm:text-sm">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[10px] font-semibold text-white">
                    {getInitials(event.photographer.displayName)}
                  </span>
                  <span className="font-medium text-white">
                    {event.photographer.displayName}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-zinc-400" />
                  {event.locationCity}/{event.locationState}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <CalendarDays className="h-4 w-4 text-zinc-400" />
                  {new Date(event.eventDate).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </span>
              </div>
            </div>

            {/* Resumo numérico da galeria */}
            <div className="flex shrink-0 items-center gap-4 self-start rounded-xl border border-white/12 bg-black/40 px-4 py-3 backdrop-blur-xs lg:self-end">
              <div>
                <p className="text-[11px] text-zinc-400">Fotos na galeria</p>
                <p className="inline-flex items-center gap-1.5 font-mono text-base font-semibold text-white tabular-nums">
                  <Camera className="h-4 w-4 text-[#7c3aed]" />
                  {event.totalReadyPhotos.toLocaleString("pt-BR")}
                </p>
              </div>
              <div className="h-8 w-px bg-white/15" />
              <div>
                <p className="text-[11px] text-zinc-400">A partir de</p>
                <p className="font-mono text-base font-semibold text-white tabular-nums">
                  {formatBrl(event.defaultPhotoPriceCents)}
                </p>
              </div>
            </div>
          </div>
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
