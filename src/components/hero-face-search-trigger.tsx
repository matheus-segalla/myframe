"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ChevronDown,
  MapPin,
  ScanFace,
  Search,
  SlidersHorizontal,
  Tag,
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
  modality: string;
  eventDate: string;
  locationCity: string;
  locationState: string;
  photoCount: number;
  coverUrl: string | null;
}

interface HeroFaceSearchTriggerProps {
  variant?: "hero" | "banner";
  availableModalities: string[];
  availableCities: Array<{ city: string; state: string }>;
  datesByCity?: Record<string, string[]>;
  initialModality?: string;
  initialCity?: string;
  initialDate?: string;
}

function formatEventDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatBrDateFromIso(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-");
  if (!yyyy || !mm || !dd) return isoDate;
  return `${dd}/${mm}/${yyyy}`;
}

export function HeroFaceSearchTrigger({
  variant = "hero",
  availableModalities,
  availableCities,
  datesByCity = {},
  initialModality = "",
  initialCity = "",
  initialDate = "",
}: HeroFaceSearchTriggerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [modality, setModality] = useState(initialModality);
  const [city, setCity] = useState(initialCity);
  const [date, setDate] = useState(initialDate);

  function handleOpenModal() {
    setModality(initialModality);
    setCity(initialCity);
    setDate(initialDate);
    setOpen(true);
  }

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<FilteredEventItem[]>([]);

  const filledCount =
    (modality.trim() ? 1 : 0) + (city.trim() ? 1 : 0) + (date.trim() ? 1 : 0);
  const allFiltersFilled = filledCount === 3;
  const hasAnyFilter = filledCount > 0;
  const suggestedDatesForCity = city ? (datesByCity[city] ?? []).slice(0, 4) : [];

  async function handleFilterSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!allFiltersFilled) return;

    setBusy(true);
    setError(null);
    setHasSearched(true);

    try {
      const params = new URLSearchParams({
        modality: modality.trim(),
        city: city.trim(),
        date: date.trim(),
      });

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
      {variant === "banner" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ScanFace className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground sm:text-base">
                Procure pelo seu rosto, em segundos.
              </p>
              <p className="text-xs text-muted-foreground">
                Selecione modalidade, cidade e data para encontrar suas fotos com uma selfie.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:w-auto"
          >
            <ScanFace className="h-4 w-4 shrink-0" />
            <span>Buscar com selfie</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      ) : (
        <div className="w-full max-w-xl">
          <button
            type="button"
            onClick={handleOpenModal}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/8 px-5 text-sm font-semibold text-primary transition-colors duration-150 ease-out hover:border-primary/50 hover:bg-primary/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <ScanFace className="h-4 w-4 shrink-0" />
            <span>Encontrar fotos com sua selfie</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        variant="dialog"
        title="Encontrar fotos com sua selfie"
        description="Selecione os 3 filtros obrigatórios para localizar o evento exato antes da busca facial."
        icon={<ScanFace className="h-5 w-5" />}
        closeDisabled={busy}
        className="max-w-xl"
      >
        <div className="space-y-5 p-5">
          <form onSubmit={handleFilterSubmit} className="space-y-4">
            {/* Modalidade * + Cidade * + Data * */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="face-prefilter-modality">
                  Modalidade do evento <span className="text-error">*</span>
                </Label>
                <div className="relative">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <select
                    id="face-prefilter-modality"
                    required
                    disabled={availableModalities.length === 0 || busy}
                    value={modality}
                    onChange={(e) => setModality(e.target.value)}
                    className="flex h-11 w-full appearance-none rounded-lg border border-input bg-card pl-9 pr-9 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">
                      {availableModalities.length === 0
                        ? "Nenhuma modalidade disponível no momento"
                        : "Selecione uma modalidade..."}
                    </option>
                    {availableModalities.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="face-prefilter-city">
                  Cidade <span className="text-error">*</span>
                </Label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <select
                    id="face-prefilter-city"
                    required
                    disabled={availableCities.length === 0 || busy}
                    value={city}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setCity(nextCity);
                      const cityDates = datesByCity[nextCity];
                      if (cityDates?.length && !date) {
                        setDate(cityDates[0]);
                      }
                    }}
                    className="flex h-11 w-full appearance-none rounded-lg border border-input bg-card pl-9 pr-9 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">
                      {availableCities.length === 0
                        ? "Nenhuma cidade disponível no momento"
                        : "Selecione uma cidade..."}
                    </option>
                    {availableCities.map((c) => (
                      <option key={c.city} value={c.city}>
                        {c.city} ({c.state})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="face-prefilter-date">
                  Data do evento <span className="text-error">*</span>
                </Label>
                <Input
                  id="face-prefilter-date"
                  type="date"
                  required
                  disabled={busy}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11"
                />
              </div>
            </div>

            {/* Sugestões rápidas de datas disponíveis na cidade selecionada */}
            {suggestedDatesForCity.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-secondary/40 px-3 py-2">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Datas disponíveis em {city}:
                </span>
                {suggestedDatesForCity.map((iso) => {
                  const isSelected = date === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setDate(iso)}
                      className={`inline-flex min-h-7 cursor-pointer items-center rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors duration-150 ease-out ${
                        isSelected
                          ? "border-primary bg-primary/12 text-primary"
                          : "border-border bg-card text-foreground hover:border-primary/40"
                      }`}
                    >
                      {formatBrDateFromIso(iso)}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs text-muted-foreground tabular-nums">
                <strong
                  className={
                    allFiltersFilled
                      ? "font-semibold text-success"
                      : "font-semibold text-foreground"
                  }
                >
                  {filledCount}/3
                </strong>{" "}
                filtros obrigatórios preenchidos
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
                  disabled={!allFiltersFilled || busy}
                  className="h-11 bg-primary text-primary-foreground hover:bg-brand-accent"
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
                  key={`face-prefilter-skeleton-${idx}`}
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
                description="Não encontramos eventos com essa combinação de modalidade, cidade e data. Ajuste um dos 3 filtros para tentar novamente."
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
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            {ev.modality}
                          </span>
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
                      className="h-11 w-full shrink-0 bg-primary text-primary-foreground hover:bg-brand-accent sm:w-auto"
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
