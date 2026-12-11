import Link from "next/link";
import { ChevronDown, MapPin, Search, Tag, X } from "lucide-react";
import { EventPosterCard } from "@/components/event-card";
import { HeroFaceSearchTrigger } from "@/components/hero-face-search-trigger";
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

export default async function EventosDiscoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; modality?: string; city?: string; date?: string }>;
}) {
  const { q, modality, city, date } = await searchParams;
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
    !city ||
    filtersMeta.cities.some((c) => c.city.toLowerCase() === city.toLowerCase());
  const availableModalities = filtersMeta.modalities;
  const hasSelectedModalityInList =
    !modality ||
    availableModalities.some((m) => m.toLowerCase() === modality.toLowerCase());

  const hasFilters = Boolean(q || modality || city || date);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicHeader activeRoute="events" />

      <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {/* Topo compacto focado na busca em 1 linha */}
        <div className="space-y-4">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
            Encontre suas fotos
          </h1>

          <form
            key={`${q ?? ""}|${modality ?? ""}|${city ?? ""}|${date ?? ""}`}
            action="/eventos"
            method="GET"
            className="flex flex-col gap-2.5 lg:flex-row lg:items-center"
          >
            {/* Input de busca amplo */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                name="q"
                defaultValue={q ?? ""}
                placeholder="Ex: Nome do evento, fotógrafo, local..."
                className="h-11 rounded-xl bg-card pl-10"
              />
            </div>

            {/* Selects compactos à direita */}
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:shrink-0">
              <div className="relative sm:min-w-[155px]">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <select
                  name="modality"
                  defaultValue={modality ?? ""}
                  aria-label="Modalidade do evento"
                  className="flex h-11 w-full appearance-none rounded-xl border border-input bg-card pl-8 pr-8 text-xs font-medium text-foreground transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-sm"
                >
                  <option value="">Modalidade</option>
                  {!hasSelectedModalityInList && modality && (
                    <option value={modality}>{modality}</option>
                  )}
                  {availableModalities.map((mod) => (
                    <option key={mod} value={mod}>
                      {mod}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              </div>

              <Input
                name="date"
                type="date"
                defaultValue={date ?? ""}
                aria-label="Data do evento"
                className="h-11 rounded-xl bg-card text-xs sm:w-[150px] sm:text-sm"
              />

              <div className="relative col-span-2 sm:col-span-1 sm:min-w-[175px]">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <select
                  name="city"
                  defaultValue={city ?? ""}
                  aria-label="Cidade do evento"
                  className="flex h-11 w-full appearance-none rounded-xl border border-input bg-card pl-8 pr-8 text-xs font-medium text-foreground transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-sm"
                >
                  <option value="">Cidade</option>
                  {!hasSelectedCityInList && city && (
                    <option value={city}>{city}</option>
                  )}
                  {filtersMeta.cities.map((c) => (
                    <option key={c.city} value={c.city}>
                      {c.city} ({c.state})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              </div>

              <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                <Button
                  type="submit"
                  className="h-11 flex-1 rounded-xl bg-primary px-5 text-primary-foreground hover:bg-brand-accent sm:flex-none"
                >
                  Buscar
                </Button>
                {hasFilters && (
                  <Link
                    href="/eventos"
                    aria-label="Limpar filtros"
                    title="Limpar filtros"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors duration-150 ease-out hover:bg-secondary hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </form>

          {/* Banner de Busca Facial reutilizando o mesmo modal com 3 filtros obrigatórios */}
          <HeroFaceSearchTrigger
            variant="banner"
            availableModalities={filtersMeta.modalities}
            availableCities={filtersMeta.cities}
            datesByCity={filtersMeta.datesByCity}
            initialModality={modality ?? ""}
            initialCity={city ?? ""}
            initialDate={date ?? ""}
          />
        </div>

        {/* Contagem discreta */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            <strong className="font-semibold text-foreground tabular-nums">
              {events.length}
            </strong>{" "}
            {events.length === 1 ? "evento encontrado" : "eventos encontrados"}
          </span>
        </div>

        {/* Grid 4 colunas de cards verticais */}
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
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {events.map((ev) => (
              <EventPosterCard key={ev.id} event={ev} headingTag="h2" />
            ))}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
