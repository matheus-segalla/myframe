import Link from "next/link";
import { MapPin, Search, SlidersHorizontal } from "lucide-react";
import { EventCard } from "@/components/event-card";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { listPublishedPublicEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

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

      {/* Cabeçalho editorial */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10">
          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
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
              <div className="relative lg:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Nome do evento ou modalidade..."
                  className="h-11 bg-card pl-10 sm:h-10"
                />
              </div>

              <div className="relative lg:col-span-3">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="city"
                  defaultValue={city ?? ""}
                  placeholder="Cidade (ex.: São Paulo)"
                  className="h-11 bg-card pl-10 sm:h-10"
                />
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

            {/* Chips de Modalidade */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-muted-foreground">Modalidades:</span>
              {MODALIDADES.map((mod) => {
                const isActive = q?.toLowerCase() === mod.toLowerCase();
                return (
                  <Link
                    key={mod}
                    href={
                      isActive ? "/eventos" : `/eventos?q=${encodeURIComponent(mod)}`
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
            <strong className="font-mono font-semibold text-foreground tabular-nums">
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
