"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  MapPin,
  ScanFace,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

interface FilteredEventItem {
  id: string;
  title: string;
  slug: string;
  eventDate: string;
  locationCity: string;
  locationState: string;
  photoCount: number;
  coverUrl: string | null;
}

const MODALIDADES = [
  "Corrida",
  "Maratona",
  "Ciclismo",
  "MTB",
  "Triathlon",
  "Futebol",
];

function formatEventDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function HeroFaceSearchTrigger() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [modality, setModality] = useState("");
  const [city, setCity] = useState("");
  const [date, setDate] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<FilteredEventItem[]>([]);

  const hasAnyFilter = Boolean(modality.trim() || city.trim() || date.trim());

  async function handleFilterSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!hasAnyFilter) return;

    setBusy(true);
    setError(null);
    setHasSearched(true);

    try {
      const params = new URLSearchParams();
      if (modality.trim()) params.set("q", modality.trim());
      if (city.trim()) params.set("city", city.trim());
      if (date.trim()) params.set("date", date.trim());

      const res = await fetch(`/api/events?${params.toString()}`);
      const data = (await res.json().catch(() => ({}))) as {
        events?: FilteredEventItem[];
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error || "Não foi possível buscar os eventos compatíveis.",
        );
      }

      setResults(data.events ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao filtrar eventos.",
      );
      setResults([]);
    } finally {
      setBusy(false);
    }
  }

  function handleClearFilters() {
    setModality("");
    setCity("");
    setDate("");
    setError(null);
    setHasSearched(false);
    setResults([]);
  }

  function handleSelectEvent(slug: string) {
    setOpen(false);
    router.push(`/eventos/${slug}?selfie=1`);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#5844ED]/30 bg-[#5844ED]/8 px-4 text-sm font-semibold text-[#5844ED] transition-colors duration-150 ease-out hover:border-[#5844ED]/50 hover:bg-[#5844ED]/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5844ED] focus-visible:ring-offset-2 focus-visible:ring-offset-card dark:text-[#a78bfa]"
        >
          <ScanFace className="h-4 w-4 shrink-0" />
          <span>Encontrar fotos com sua selfie</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </button>
        <span className="text-xs text-muted-foreground">
          Pré-filtro por cidade, data e modalidade
        </span>
      </div>

      <Modal
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        variant="dialog"
        title="Encontrar fotos com sua selfie"
        description="Filtre primeiro o evento por cidade, data ou modalidade para uma busca facial rápida e precisa."
        icon={<ScanFace className="h-5 w-5" />}
        closeDisabled={busy}
        className="max-w-xl"
      >
        <div className="space-y-5 p-5">
          <form onSubmit={handleFilterSubmit} className="space-y-4">
            {/* Modalidade */}
            <div className="space-y-2">
              <Label>Modalidade do evento</Label>
              <div className="flex flex-wrap gap-2">
                {MODALIDADES.map((item) => {
                  const active = modality === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setModality(active ? "" : item)}
                      className={`inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3.5 py-1 text-xs font-medium transition-colors duration-150 ease-out ${
                        active
                          ? "border-[#5844ED] bg-[#5844ED] text-white"
                          : "border-border bg-background text-muted-foreground hover:border-[#5844ED]/40 hover:text-foreground"
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cidade + Data */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="face-prefilter-city">Cidade</Label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="face-prefilter-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex.: São Paulo"
                    className="h-11 pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="face-prefilter-date">Data do evento</Label>
                <Input
                  id="face-prefilter-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs text-muted-foreground">
                Preencha pelo menos 1 filtro para localizar o evento.
              </p>
              <div className="flex items-center gap-2">
                {hasAnyFilter && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClearFilters}
                    disabled={busy}
                    className="h-11"
                  >
                    Limpar
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={!hasAnyFilter || busy}
                  className="h-11 bg-[#5844ED] text-white hover:bg-[#7C3AED]"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {busy ? "Buscando..." : "Buscar eventos compatíveis"}
                </Button>
              </div>
            </div>
          </form>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Lista de Eventos Compatíveis */}
          {busy && (
            <div className="space-y-2.5 border-t border-border pt-4">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 rounded-xl border border-border p-3"
                >
                  <Skeleton className="h-14 w-20 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-10 w-32 shrink-0 rounded-lg" />
                </div>
              ))}
            </div>
          )}

          {!busy && hasSearched && !error && results.length === 0 && (
            <div className="border-t border-border pt-4">
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="Nenhum evento compatível encontrado"
                description="Tente remover a data exata ou buscar apenas por cidade ou modalidade."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClearFilters}
                    className="h-11"
                  >
                    Limpar filtros
                  </Button>
                }
              />
            </div>
          )}

          {!busy && results.length > 0 && (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground tabular-nums">
                {results.length}{" "}
                {results.length === 1
                  ? "evento compatível"
                  : "eventos compatíveis"}
              </p>

              <ul className="space-y-2.5">
                {results.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ev.coverUrl ?? "/hero/running-marathon.jpg"}
                        alt={ev.title}
                        className="h-14 w-20 shrink-0 rounded-lg border border-border bg-muted object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {ev.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="h-3 w-3 shrink-0 text-primary" />
                            {formatEventDate(ev.eventDate)}
                          </span>
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" />
                            <span className="truncate">
                              {ev.locationCity}/{ev.locationState}
                            </span>
                          </span>
                          <span className="tabular-nums">
                            {ev.photoCount.toLocaleString("pt-BR")} fotos
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      onClick={() => handleSelectEvent(ev.slug)}
                      className="h-11 w-full shrink-0 bg-[#5844ED] text-white hover:bg-[#7C3AED] sm:w-auto"
                    >
                      <ScanFace className="h-4 w-4" />
                      Buscar com selfie
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
