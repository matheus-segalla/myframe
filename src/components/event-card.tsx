import Link from "next/link";
import { Camera, MapPin } from "lucide-react";
import type { PublicEventSummary } from "@/modules/catalog/public";

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function getDateBadgeParts(isoDate: string): { day: string; month: string } {
  const date = new Date(isoDate);
  const day = date
    .toLocaleDateString("pt-BR", { day: "2-digit", timeZone: "UTC" })
    .padStart(2, "0");
  const month = date
    .toLocaleDateString("pt-BR", { month: "short", timeZone: "UTC" })
    .replace(".", "")
    .toUpperCase();
  return { day, month };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EventPosterCard({
  event,
  headingTag = "h3",
}: {
  event: PublicEventSummary;
  headingTag?: "h2" | "h3";
}) {
  const { day, month } = getDateBadgeParts(event.eventDate);
  const Heading = headingTag;

  return (
    <Link
      href={`/eventos/${event.slug}`}
      className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-muted transition-all duration-200 ease-out hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {event.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.coverUrl}
          alt={event.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-secondary text-xs text-muted-foreground">
          <Camera className="h-6 w-6 opacity-50" />
          <span>Capa em processamento</span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/92 via-[#09090b]/35 to-black/15" />

      {/* Topo esquerdo: Fotógrafo */}
      <div className="absolute left-3 top-3 inline-flex max-w-[68%] items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-zinc-900 shadow-xs backdrop-blur-xs">
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/12 text-[9px] font-bold text-primary">
          {getInitials(event.photographerName)}
        </span>
        <span className="truncate">{event.photographerName}</span>
      </div>

      {/* Topo direito: Data */}
      <div className="absolute right-3 top-3 rounded-lg bg-[#09090b]/75 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-xs tabular-nums">
        {day} {month}
      </div>

      {/* Base: Título, Local, Modalidade/Fotos e Preço */}
      <div className="absolute inset-x-3.5 bottom-3.5 space-y-1.5">
        <Heading className="line-clamp-2 text-base font-bold leading-snug text-white transition-colors duration-150 ease-out group-hover:text-zinc-100 sm:text-lg">
          {event.title}
        </Heading>

        <p className="inline-flex max-w-full items-center gap-1 text-xs text-zinc-200">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
          <span className="truncate">
            {event.locationCity}, {event.locationState}
          </span>
        </p>

        <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-zinc-300 tabular-nums">
          <span className="truncate">
            {event.modality} · {event.photoCount}{" "}
            {event.photoCount === 1 ? "foto" : "fotos"}
          </span>
          <span className="shrink-0 font-semibold text-white">
            {formatBrl(event.defaultPhotoPriceCents)}
          </span>
        </div>
      </div>
    </Link>
  );
}
