import Link from "next/link";
import { CalendarDays, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { Badge } from "@/components/ui/badge";
import { listPublishedPublicEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const MODALIDADES = [
  "Maratona",
  "Corrida",
  "MTB",
  "Ciclismo",
  "Triathlon",
  "Futebol",
];

export default async function EventosDiscoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; date?: string }>;
}) {
  const { q, city, date } = await searchParams;
  const events = await listPublishedPublicEvents({
    query: q,
    city,
    date,
  });

  const hasFilters = Boolean(q || city || date);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader activeRoute="events" />

      <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-2">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Descoberta de Eventos
          </h1>
          <p className="text-sm text-muted-foreground">
            Filtre por modalidade, cidade ou data do evento para localizar sua
            galeria.
          </p>
        </div>

        {/* Barra de Filtros */}
        <section className="space-y-4 rounded-xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
          <form
            action="/eventos"
            method="GET"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
          >
            <div className="relative lg:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                name="q"
                defaultValue={q ?? ""}
                placeholder="Nome do evento ou modalidade..."
                className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>

            <div className="relative lg:col-span-3">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                name="city"
                defaultValue={city ?? ""}
                placeholder="Cidade (ex.: São Paulo)"
                className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>

            <div className="relative lg:col-span-2">
              <input
                name="date"
                type="date"
                defaultValue={date ?? ""}
                aria-label="Data do evento"
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground shadow-2xs transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>

            <div className="flex gap-2 lg:col-span-2">
              <button
                type="submit"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filtrar
              </button>
              {hasFilters && (
                <Link
                  href="/eventos"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-secondary px-3 text-xs text-muted-foreground hover:text-foreground"
                >
                  Limpar
                </Link>
              )}
            </div>
          </form>

          {/* Chips de Modalidade */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-muted-foreground">Modalidades:</span>
            {MODALIDADES.map((mod) => {
              const isActive = q?.toLowerCase() === mod.toLowerCase();
              return (
                <Link
                  key={mod}
                  href={isActive ? "/eventos" : `/eventos?q=${encodeURIComponent(mod)}`}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mod}
                </Link>
              );
            })}
          </div>
        </section>

        {/* Resultados */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            <strong className="text-foreground tabular-nums">{events.length}</strong>{" "}
            {events.length === 1 ? "evento encontrado" : "eventos encontrados"}
          </span>
        </div>

        {events.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center shadow-sm">
            <p className="text-sm text-muted-foreground">
              Nenhum evento corresponde aos filtros selecionados.
            </p>
            <Link
              href="/eventos"
              className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
            >
              Ver todos os eventos publicados
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <Link
                key={ev.id}
                href={`/eventos/${ev.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
                  {ev.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={ev.coverUrl}
                      alt={ev.title}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                      Sem capa disponível
                    </div>
                  )}
                  <div className="absolute right-3 top-3">
                    <Badge className="border border-border/80 bg-card/95 text-foreground shadow-xs backdrop-blur-xs tabular-nums">
                      {ev.photoCount} {ev.photoCount === 1 ? "foto" : "fotos"}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
                    <h2 className="text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {ev.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {new Date(ev.eventDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {ev.locationCity}/{ev.locationState}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                    <span className="truncate text-muted-foreground">
                      Por <strong className="text-foreground">{ev.photographerName}</strong>
                    </span>
                    <span className="font-mono font-semibold text-primary tabular-nums">
                      {formatBrl(ev.defaultPhotoPriceCents)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
