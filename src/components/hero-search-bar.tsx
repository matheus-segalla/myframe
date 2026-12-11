"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, MapPin, Search, X } from "lucide-react";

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

export function HeroSearchBar({
  defaultQuery = "",
  recentEvents,
  isFallbackSuggestions = false,
}: HeroSearchBarProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState(defaultQuery);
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
    return recentEvents
      .filter((item) => !qNorm || item.title.toLowerCase().includes(qNorm))
      .slice(0, 4);
  }, [recentEvents, query]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsOpen(false);

    const trimmed = query.trim();
    router.push(
      trimmed ? `/eventos?q=${encodeURIComponent(trimmed)}` : "/eventos",
    );
  }

  return (
    <div ref={containerRef} className="relative max-w-xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Buscar evento pelo nome"
        className="flex flex-col gap-1.5 rounded-2xl border border-zinc-200 bg-card p-1.5 shadow-xl shadow-zinc-900/5 transition-all duration-150 ease-out focus-within:border-[#5844ED] focus-within:ring-2 focus-within:ring-[#5844ED]/15 dark:border-zinc-800 dark:shadow-black/30 sm:flex-row sm:items-center sm:gap-2"
      >
        <div className="relative flex-1">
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
            placeholder="Buscar pelo nome do evento..."
            aria-label="Nome do evento"
            className="h-11 w-full rounded-xl bg-transparent pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5844ED] px-5 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#7C3AED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5844ED] focus-visible:ring-offset-2 focus-visible:ring-offset-card"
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
              {isFallbackSuggestions
                ? "Eventos recentes em destaque"
                : "Eventos recentes"}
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
