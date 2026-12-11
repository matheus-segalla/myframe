import Link from "next/link";
import { Calendar, ChevronDown, MapPin, Search, SlidersHorizontal, Tag } from "lucide-react";
import { EventCard } from "@/components/event-card";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  listPublishedEventLocations,
  listPublishedPublicEvents,
} from "@/modules/catalog";

export const dynamic = "force-dynamic";

const MODALIDADES = [
  "Maratona",
  "Corrida",
  "MTB",
  "Ciclismo",
  "Triathlon",
  "Futebol",
];

function getNextWeekendIsoDate(): string {
  const now = new Date();
  const day = now.getDay();
  const daysUntilSaturday = day === 6 || day === 0 ? 0 : 6 - day;
  const target = new Date(now);
  target.setDate(now.getDate() + daysUntilSaturday);
  return target.toISOString().slice(0, 10);
}

export default async function EventosDiscoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; modality?: string; city?: string; date?: string }>;
}) {
  const { q, modality, city, date } = await searchParams;
  const weekendIso = getNextWeekendIsoDate();
  const isWeekendActive = date === weekendIso;
  const [events, filtersMeta] = await Promise.all([
    listPublishedPublicEvents({
      query: q,
      modality,
      city,
      date,
    }),
    listPublishedEventLocations(),
  ]);
  const hasSelectedCityInList =
    !city || filtersMeta.cities.some((c) => c.city.toLowerCase() === city.toLowerCase());
  const availableModalities =
    filtersMeta.modalities.length > 0 ? filtersMeta.modalities : MODALIDADES;
  const hasSelectedModalityInList =
    !modality ||
    availableModalities.some((m) => m.toLowerCase() === modality.toLowerCase());

  const hasFilters = Boolean(q || modality || city || date);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader activeRoute="events" />

      {/* Cabeçalho editorial */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
              Descoberta de Eventos
            </h1>
            <p className="text-sm text-muted-foreground">
              Filtre por modalidade, cidade ou data do evento para localizar sua
              galeria oficial.
            </p>
          </div>

          {/* Barra de Filtros */}
          <div className="space-y-4 rounded-xl border border-border bg-background p-4 sm:p-5">
            <form
              action="/eventos"
              method="GET"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
            >
              <div className="relative lg:col-span-3">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Nome do evento..."
                  className="h-11 bg-card pl-10 sm:h-10"
                />
              </div>

              <div className="relative lg:col-span-3">
                <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select
                  name="modality"
                  defaultValue={modality ?? ""}
                  aria-label="Modalidade do evento"
                  className="flex h-11 w-full appearance-none rounded-lg border border-input bg-card pl-10 pr-9 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-10"
                >
                  <option value="">Todas as modalidades</option>
                  {!hasSelectedModalityInList && modality && (
                    <option value={modality}>{modality}</option>
                  )}
                  {availableModalities.map((mod) => (
                    <option key={mod} value={mod}>
                      {mod}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              </div>

              <div className="relative lg:col-span-2">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select
                  name="city"
                  defaultValue={city ?? ""}
                  aria-label="Cidade do evento"
                  className="flex h-11 w-full appearance-none rounded-lg border border-input bg-card pl-10 pr-9 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-10"
                >
                  <option value="">Todas as cidades</option>
                  {!hasSelectedCityInList && city && (
                    <option value={city}>{city}</option>
                  )}
                  {filtersMeta.cities.map((c) => (
                    <option key={c.city} value={c.city}>
                      {c.city} ({c.state})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              </div>

              <div className="relative lg:col-span-2">
                <Input
                  name="date"
                  type="date"
                  defaultValue={date ?? ""}
                  aria-label="Data do evento"
                  className="h-11 bg-card sm:h-10"
                />
              </div>

              <div className="flex gap-2 lg:col-span-2">
                <Button type="submit" className="h-11 flex-1 sm:h-10">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filtrar
                </Button>
                {hasFilters && (
                  <Link
                    href="/eventos"
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-muted-foreground transition-colors duration-150 ease-out hover:bg-secondary hover:text-foreground sm:h-10"
                  >
                    Limpar
                  </Link>
                )}
              </div>
            </form>

            {/* Chips de Modalidade e Período */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-muted-foreground">Explorar:</span>
              <Link
                href={isWeekendActive ? "/eventos" : `/eventos?date=${weekendIso}`}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition-colors duration-150 ease-out ${
                  isWeekendActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-primary/30 bg-primary/8 text-primary hover:border-primary/50 hover:bg-primary/14"
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Este fim de semana
              </Link>
              {availableModalities.map((mod) => {
                const isActive = modality?.toLowerCase() === mod.toLowerCase();
                return (
                  <Link
                    key={mod}
                    href={
                      isActive
                        ? "/eventos"
                        : `/eventos?modality=${encodeURIComponent(mod)}`
                    }
                    className={`inline-flex min-h-9 items-center rounded-full border px-3.5 py-1 text-xs font-medium transition-colors duration-150 ease-out ${
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    {mod}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {/* Resultados */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            <strong className="font-semibold text-foreground tabular-nums">
              {events.length}
            </strong>{" "}
            {events.length === 1 ? "evento encontrado" : "eventos encontrados"}
          </span>
        </div>

        {events.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="Nenhum evento encontrado"
            description="Nenhum evento corresponde aos filtros selecionados. Tente ajustar a busca ou limpar os filtros."
            action={
              <Link
                href="/eventos"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors duration-150 ease-out hover:bg-secondary"
              >
                Ver todos os eventos publicados
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} headingTag="h2" />
            ))}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
