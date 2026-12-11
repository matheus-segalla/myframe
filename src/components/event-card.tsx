import Link from "next/link";
import { ArrowRight, CalendarDays, Camera, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

export function FeaturedEventCard({ event }: { event: PublicEventSummary }) {
  const { day, month } = getDateBadgeParts(event.eventDate);

  return (
    <Link
      href={`/eventos/${event.slug}`}
      className="group grid overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 ease-out hover:border-primary/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background lg:grid-cols-12"
    >
      {/* Foto de capa grande */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted lg:col-span-7 lg:aspect-auto lg:min-h-[340px]">
        {event.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.coverUrl}
            alt={event.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-secondary text-xs text-muted-foreground">
            <Camera className="h-6 w-6 opacity-50" />
            <span>Capa em processamento</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent" />

        {/* Selo de data editorial */}
        <div className="absolute left-4 top-4 flex flex-col items-center justify-center rounded-lg bg-[#09090b]/80 px-2.5 py-1.5 text-center text-white backdrop-blur-xs">
          <span className="font-mono text-sm font-semibold leading-none tabular-nums">
            {day}
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-wider text-zinc-300">
            {month}
          </span>
        </div>

        {/* Contador de fotos */}
        <div className="absolute right-4 top-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#09090b]/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs font-mono tabular-nums">
            <Camera className="h-3.5 w-3.5 text-zinc-300" />
            {event.photoCount} {event.photoCount === 1 ? "foto" : "fotos"}
          </span>
        </div>
      </div>

      {/* Conteúdo editorial */}
      <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="bg-primary/12 text-primary border border-primary/20">
              Galeria em destaque
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              {event.locationCity}/{event.locationState}
            </span>
          </div>

          <h3 className="font-serif text-2xl font-semibold leading-snug tracking-tight text-foreground transition-colors duration-150 ease-out group-hover:text-primary sm:text-[28px]">
            {event.title}
          </h3>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <CalendarDays className="h-3.5 w-3.5" />
              {new Date(event.eventDate).toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </span>
          </div>
        </div>

        <div className="space-y-4 border-t border-border pt-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-foreground">
                {getInitials(event.photographerName)}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Fotografia por</p>
                <p className="truncate text-xs font-medium text-foreground">
                  {event.photographerName}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">A partir de</p>
              <p className="font-mono text-base font-semibold text-foreground tabular-nums">
                {formatBrl(event.defaultPhotoPriceCents)}
              </p>
            </div>
          </div>

          <div className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out group-hover:bg-primary/90">
            Explorar galeria
            <ArrowRight className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </Link>
  );
}

export function EventCard({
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
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 ease-out hover:border-primary/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        {event.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.coverUrl}
            alt={event.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-secondary text-xs text-muted-foreground">
            <Camera className="h-5 w-5 opacity-50" />
            <span>Capa em processamento</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />

        {/* Selo de data editorial */}
        <div className="absolute left-3 top-3 flex flex-col items-center justify-center rounded-md bg-[#09090b]/80 px-2 py-1 text-center text-white backdrop-blur-xs">
          <span className="font-mono text-xs font-semibold leading-none tabular-nums">
            {day}
          </span>
          <span className="mt-0.5 text-[9px] font-medium tracking-wider text-zinc-300">
            {month}
          </span>
        </div>

        {/* Quantidade de fotos */}
        <div className="absolute right-3 top-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#09090b]/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs font-mono tabular-nums">
            {event.photoCount} {event.photoCount === 1 ? "foto" : "fotos"}
          </span>
        </div>

        {/* Localização sutil sobre a base da imagem */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-white/90">
          <span className="inline-flex items-center gap-1 truncate drop-shadow-xs">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {event.locationCity}/{event.locationState}
            </span>
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-1.5">
          <Heading className="line-clamp-2 text-base font-semibold leading-snug text-foreground transition-colors duration-150 ease-out group-hover:text-primary sm:text-lg">
            {event.title}
          </Heading>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-foreground">
              {getInitials(event.photographerName)}
            </span>
            <span className="truncate text-muted-foreground">
              <strong className="font-medium text-foreground">
                {event.photographerName}
              </strong>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="font-mono font-semibold text-primary tabular-nums">
              {formatBrl(event.defaultPhotoPriceCents)}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
        </div>
      </div>
    </Link>
  );
}
