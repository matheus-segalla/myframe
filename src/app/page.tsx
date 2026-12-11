import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  Images,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { EventCard } from "@/components/event-card";
import {
  HeroSearchBar,
  type HeroAutocompleteItem,
} from "@/components/hero-search-bar";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { listPublishedPublicEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

const QUICK_CATEGORIES = ["Corrida", "Ciclismo", "MTB", "Triathlon"];

const HERO_DIFFERENTIALS = [
  {
    icon: Zap,
    label: "Pix instantâneo com liberação automática",
  },
  {
    icon: Camera,
    label: "Originais em alta sem marca d'água",
  },
  {
    icon: ShieldCheck,
    label: "Conformidade LGPD",
  },
];

const EDITORIAL_SHOWCASE = [
  {
    id: "editorial-1",
    title: "Maratona Internacional de São Paulo",
    location: "São Paulo, SP",
    dateLabel: "14 dez 2026",
    photoCount: 4280,
    coverUrl: "/hero/running-marathon.jpg",
    href: "/eventos?q=Corrida",
  },
  {
    id: "editorial-2",
    title: "Desafio Serra do Rio — Ciclismo",
    location: "Petrópolis, RJ",
    dateLabel: "13 dez 2026",
    photoCount: 1890,
    coverUrl: "/hero/cycling-peloton.jpg",
    href: "/eventos?q=Ciclismo",
  },
  {
    id: "editorial-3",
    title: "Triathlon Costa Verde Sprint",
    location: "Florianópolis, SC",
    dateLabel: "12 dez 2026",
    photoCount: 2450,
    coverUrl: "/hero/triathlon-finish.jpg",
    href: "/eventos?q=Triathlon",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: ScanFace,
    title: "Encontre suas fotos em segundos",
    description:
      "Busque pelo nome do evento, filtre por subálbum ou horário exato da passagem — ou use a busca por selfie quando disponível.",
  },
  {
    step: "02",
    icon: Images,
    title: "Escolha sem cadastro obrigatório",
    description:
      "Compare as prévias em tela cheia no Photo Viewer, monte seu carrinho em qualquer celular e pague apenas pelas fotos que amar.",
  },
  {
    step: "03",
    icon: Zap,
    title: "Pix instantâneo e download imediato",
    description:
      "Confirmou o Pix, os arquivos originais em alta resolução e sem marca d'água são liberados na hora, com acesso garantido.",
  },
];

function getNextWeekendIsoDate(): string {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const daysUntilSaturday = day === 6 ? 0 : day === 0 ? 0 : 6 - day;
  const target = new Date(now);
  target.setDate(now.getDate() + daysUntilSaturday);
  return target.toISOString().slice(0, 10);
}

function formatShortDate(date: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(typeof date === "string" ? new Date(date) : date);
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const events = await listPublishedPublicEvents(q);
  const weekendIso = getNextWeekendIsoDate();

  // Autocomplete items: usa eventos reais publicados; caso ainda vazio, exibe sugestões editoriais
  const hasRealEvents = events.length > 0;
  const autocompleteItems: HeroAutocompleteItem[] = hasRealEvents
    ? events.slice(0, 6).map((ev, idx) => ({
        id: ev.id,
        href: `/eventos/${ev.slug}`,
        title: ev.title,
        dateLabel: formatShortDate(ev.eventDate),
        locationLabel: `${ev.locationCity}, ${ev.locationState}`,
        coverUrl:
          ev.coverUrl ??
          EDITORIAL_SHOWCASE[idx % EDITORIAL_SHOWCASE.length].coverUrl,
        photoCount: ev.photoCount,
      }))
    : EDITORIAL_SHOWCASE.map((item) => ({
        id: item.id,
        href: item.href,
        title: item.title,
        dateLabel: item.dateLabel,
        locationLabel: item.location,
        coverUrl: item.coverUrl,
        photoCount: item.photoCount,
      }));

  // Vitrine visual da coluna direita: prioriza capas reais e completa com fotos esportivas editoriais
  const realCovers = events.filter((ev) => Boolean(ev.coverUrl));
  const showcaseSlots = [0, 1, 2].map((idx) => {
    const realEv = realCovers[idx];
    if (realEv && realEv.coverUrl) {
      return {
        id: realEv.id,
        href: `/eventos/${realEv.slug}`,
        title: realEv.title,
        location: `${realEv.locationCity}/${realEv.locationState}`,
        photoCount: realEv.photoCount,
        coverUrl: realEv.coverUrl,
      };
    }
    const fallback = EDITORIAL_SHOWCASE[idx];
    return {
      id: fallback.id,
      href: fallback.href,
      title: fallback.title,
      location: fallback.location,
      photoCount: fallback.photoCount,
      coverUrl: fallback.coverUrl,
    };
  });

  const [primaryVisual, secondaryVisualA, secondaryVisualB] = showcaseSlots;
  const featuredEvents = events.slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader activeRoute="home" />

      {/* Hero Section compacta para revelar Eventos em Destaque na base da viewport */}
      <section className="relative overflow-x-clip border-b border-border bg-card">
        <div className="mx-auto max-w-[1360px] px-4 py-7 sm:px-6 sm:py-10 lg:py-12">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Coluna Esquerda: Proposta, Busca Elevada com Autocomplete, Chips e Diferenciais */}
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-[#5844ED]" />
                Marketplace brasileiro de fotografia de eventos
              </div>

              <div className="space-y-3">
                <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-foreground sm:text-[46px] lg:text-[50px]">
                  Cada momento merece ser encontrado.
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Explore galerias oficiais de corridas, ciclismo e eventos regionais
                  sem cadastro obrigatório. Encontre suas fotos em segundos e baixe o
                  original em alta resolução na hora via Pix.
                </p>
              </div>

              {/* Barra de busca elevada com dois campos + dropdown de autocomplete */}
              <HeroSearchBar
                defaultQuery={q ?? ""}
                recentEvents={autocompleteItems}
                isFallbackSuggestions={!hasRealEvents}
              />

              {/* Chips rápidos: tempo + categorias */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Explorar:
                </span>
                <Link
                  href={`/eventos?date=${weekendIso}`}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#5844ED]/25 bg-[#5844ED]/8 px-3 py-1 text-xs font-medium text-[#5844ED] transition-colors duration-150 ease-out hover:border-[#5844ED]/50 hover:bg-[#5844ED]/14 dark:text-[#a78bfa]"
                >
                  <Calendar className="h-3 w-3" />
                  Este fim de semana
                </Link>
                {QUICK_CATEGORIES.map((category) => (
                  <Link
                    key={category}
                    href={`/eventos?q=${encodeURIComponent(category)}`}
                    className="inline-flex min-h-8 items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors duration-150 ease-out hover:border-[#5844ED]/40 hover:text-foreground"
                  >
                    {category}
                  </Link>
                ))}
              </div>

              {/* Barra horizontal discreta com os 3 diferenciais (sem contadores zerados) */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                {HERO_DIFFERENTIALS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[#5844ED] dark:text-[#8B5CF6]" />
                      <span>{item.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Coluna Direita: Vitrine Fotográfica com Glow Radial #5844ED/10 + Card Glassmorphism */}
            <div className="relative lg:col-span-5">
              {/* Glow radial sutil #5844ED/10 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 -z-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(88,68,237,0.12)_0%,rgba(88,68,237,0.04)_45%,transparent_72%)] blur-2xl"
              />

              <div className="relative z-10 pb-5 sm:pb-6">
                <div className="grid grid-cols-12 gap-3">
                  {/* Foto principal em destaque */}
                  <Link
                    href={primaryVisual.href}
                    className="group relative col-span-12 aspect-[16/10] overflow-hidden rounded-2xl border border-border/80 bg-muted shadow-sm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primaryVisual.coverUrl}
                      alt={primaryVisual.title}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#09090b]/85 via-[#09090b]/35 to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-zinc-300">
                          {primaryVisual.location}
                        </p>
                        <p className="truncate text-sm font-semibold leading-tight tracking-tight sm:text-base">
                          {primaryVisual.title}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium backdrop-blur-xs tabular-nums">
                        {primaryVisual.photoCount.toLocaleString("pt-BR")} fotos
                      </span>
                    </div>
                  </Link>

                  {/* Duas fotos esportivas secundárias */}
                  {[secondaryVisualA, secondaryVisualB].map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="group relative col-span-6 aspect-[16/10] overflow-hidden rounded-2xl border border-border/80 bg-muted shadow-sm"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#09090b]/80 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3 text-white">
                        <p className="truncate text-xs font-medium">
                          {item.title}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Card Flutuante Glassmorphism: Preview de foto encontrada */}
                <div className="absolute -bottom-1 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-[300px]">
                  <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/85 p-2.5 shadow-xl shadow-zinc-900/15 backdrop-blur-md dark:border-white/15 dark:bg-zinc-900/85 dark:shadow-black/50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primaryVisual.coverUrl}
                      alt="Prévia de foto encontrada #4082"
                      className="h-12 w-12 shrink-0 rounded-xl border border-border/60 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#5844ED]/12 px-2 py-0.5 text-[11px] font-semibold text-[#5844ED] dark:bg-[#6D5BF5]/20 dark:text-[#a78bfa]">
                          <Sparkles className="h-2.5 w-2.5" />
                          <span className="font-mono">#4082</span>
                          <span>• Original 4K</span>
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="truncate">Liberado via Pix em segundos</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dobra Inferior: Eventos em destaque visível já na base da viewport */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-[-0.025em] text-foreground sm:text-2xl">
              {q ? `Resultados para "${q}"` : "Eventos em destaque"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Galerias recentes com capa, data, cidade e entrega imediata em alta
              resolução.
            </p>
          </div>
          <Link
            href="/eventos"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary transition-colors duration-150 ease-out hover:underline sm:min-h-0"
          >
            Ver todos os eventos
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredEvents.length === 0 ? (
          <EmptyState
            icon={<Camera className="h-5 w-5" />}
            title="Nenhum evento público encontrado"
            description={
              q
                ? `Não localizamos galerias para "${q}". Tente outro termo ou explore todos os eventos disponíveis.`
                : "Assim que os fotógrafos publicarem novas galerias, os eventos aparecerão aqui."
            }
            action={
              <Link
                href="/eventos"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors duration-150 ease-out hover:bg-secondary"
              >
                Explorar descoberta
              </Link>
            }
          />
        ) : (
          <div
            className={`grid gap-5 sm:grid-cols-2 ${
              featuredEvents.length >= 4
                ? "lg:grid-cols-3 xl:grid-cols-4"
                : "lg:grid-cols-3"
            }`}
          >
            {featuredEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}

        {/* Como Funciona (Ritmo Editorial 01 / 02 / 03) */}
        <section className="mt-16 border-t border-border pt-14 sm:mt-20 sm:pt-16">
          <div className="mb-8 max-w-2xl space-y-1.5">
            <Badge variant="secondary">Simples e direto</Badge>
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
              Da linha de chegada à foto original em minutos.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                      {item.step}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chamada para Fotógrafos — Superfície Deep Zinc (#09090b) para contraste editorial */}
        <section className="mt-16 overflow-hidden rounded-2xl border border-zinc-800 bg-[#09090b] p-6 text-[#fafafa] sm:mt-20 sm:p-10 lg:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-200">
                <Camera className="h-3.5 w-3.5 text-[#7c3aed]" />
                Para Fotógrafos Profissionais
              </span>
              <h2 className="text-2xl font-bold leading-tight tracking-[-0.025em] text-white sm:text-3xl lg:text-4xl">
                Publique milhares de fotos sem travar o navegador.
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                Upload em lote com retomada automática, marca d&apos;água queimada
                nos pixels, checkout mobile ultra-rápido e repasse direto via Pix
                Split.
              </p>

              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Originais protegidos em cofre privado
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Busca por selfie opcional por evento
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <Link
                href="/cadastro-fotografo"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#5844ed] px-6 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#7c3aed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d5bf5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]"
              >
                Cadastrar como fotógrafo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/fotografo"
                className="inline-flex h-12 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-5 text-sm font-medium text-zinc-100 transition-colors duration-150 ease-out hover:border-zinc-600 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]"
              >
                Acessar painel
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
