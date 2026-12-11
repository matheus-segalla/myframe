"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, MapPin, Search } from "lucide-react";

export interface HeroAutocompleteItem {
  id: string;
  href: string;
  title: string;
  dateLabel: string;
  locationLabel: string;
  coverUrl: string;
  photoCount?: number;
}

interface HeroSearchBarProps {
  defaultQuery?: string;
  recentEvents: HeroAutocompleteItem[];
  isFallbackSuggestions?: boolean;
}

function parseDateInput(value: string): string | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const brMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brMatch) {
    const [, dd, mm, yyyy] = brMatch;
    return `${yyyy}-${mm}-${dd}`;
  }
  return null;
}

export function HeroSearchBar({
  defaultQuery = "",
  recentEvents,
  isFallbackSuggestions = false,
}: HeroSearchBarProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState(defaultQuery);
  const [locationOrDate, setLocationOrDate] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const qNorm = query.trim().toLowerCase();
    const locNorm = locationOrDate.trim().toLowerCase();

    return recentEvents
      .filter((item) => {
        const matchesQuery =
          !qNorm ||
          item.title.toLowerCase().includes(qNorm) ||
          item.locationLabel.toLowerCase().includes(qNorm);
        const matchesLoc =
          !locNorm ||
          item.locationLabel.toLowerCase().includes(locNorm) ||
          item.dateLabel.toLowerCase().includes(locNorm);
        return matchesQuery && matchesLoc;
      })
      .slice(0, 4);
  }, [recentEvents, query, locationOrDate]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsOpen(false);

    const params = new URLSearchParams();
    if (query.trim()) {
      params.set("q", query.trim());
    }
    if (locationOrDate.trim()) {
      const parsedDate = parseDateInput(locationOrDate);
      if (parsedDate) {
        params.set("date", parsedDate);
      } else {
        params.set("city", locationOrDate.trim());
      }
    }

    const qs = params.toString();
    router.push(qs ? `/eventos?${qs}` : "/eventos");
  }

  return (
    <div ref={containerRef} className="relative">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Buscar eventos de fotografia"
        className="flex flex-col gap-1.5 rounded-2xl border border-zinc-200 bg-card p-1.5 shadow-xl shadow-zinc-900/5 transition-all duration-150 ease-out focus-within:border-[#5844ED] focus-within:ring-2 focus-within:ring-[#5844ED]/15 dark:border-zinc-800 dark:shadow-black/30 sm:flex-row sm:items-center sm:gap-0"
      >
        {/* Campo 1: Nome do evento ou modalidade */}
        <div className="relative flex-1 sm:flex-[1.25]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            name="q"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            autoComplete="off"
            placeholder="Nome do evento ou modalidade"
            aria-label="Nome do evento ou modalidade"
            className="h-11 w-full rounded-xl bg-transparent pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        {/* Divisor */}
        <span
          aria-hidden="true"
          className="mx-3 h-px bg-border sm:mx-0 sm:h-6 sm:w-px"
        />

        {/* Campo 2: Cidade ou data */}
        <div className="relative flex-1">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            name="locationOrDate"
            value={locationOrDate}
            onChange={(e) => {
              setLocationOrDate(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            autoComplete="off"
            placeholder="Cidade ou data"
            aria-label="Cidade ou data"
            className="h-11 w-full rounded-xl bg-transparent pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        {/* CTA Primário */}
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5844ED] px-5 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#7C3AED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5844ED] focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:ml-1.5"
        >
          Encontrar fotos
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {/* Dropdown de Autocomplete */}
      {isOpen && filteredEvents.length > 0 && (
        <div
          role="listbox"
          aria-label="Eventos recentes"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-zinc-900/10 dark:shadow-black/40"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              {isFallbackSuggestions ? "Eventos recentes em destaque" : "Eventos recentes"}
            </span>
            <Link
              href="/eventos"
              onClick={() => setIsOpen(false)}
              className="text-xs font-medium text-primary transition-colors hover:underline"
            >
              Ver todos
            </Link>
          </div>

          <ul className="divide-y divide-border/70 p-1.5">
            {filteredEvents.map((ev) => (
              <li key={ev.id}>
                <Link
                  href={ev.href}
                  onClick={() => setIsOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 ease-out hover:bg-secondary/80"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ev.coverUrl}
                    alt={ev.title}
                    className="h-11 w-14 shrink-0 rounded-lg border border-border bg-muted object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {ev.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3 w-3 shrink-0 text-primary" />
                        {ev.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" />
                        <span className="truncate">{ev.locationLabel}</span>
                      </span>
                    </div>
                  </div>
                  {typeof ev.photoCount === "number" && ev.photoCount > 0 && (
                    <span className="hidden shrink-0 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums sm:inline-flex">
                      {ev.photoCount.toLocaleString("pt-BR")} fotos
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
