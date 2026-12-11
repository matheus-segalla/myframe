import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  CloudUpload,
  Download,
  Images,
  ScanFace,
  Search,
  ShieldCheck,
  ShoppingCart,
  Timer,
  Wallet,
  Zap,
  ZoomIn,
} from "lucide-react";
import { EventCard } from "@/components/event-card";
import { HeroFaceSearchTrigger } from "@/components/hero-face-search-trigger";
import {
  HeroSearchBar,
  type HeroAutocompleteItem,
} from "@/components/hero-search-bar";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { EmptyState } from "@/components/ui/empty-state";
import {
  listPublishedEventLocations,
  listPublishedPublicEvents,
} from "@/modules/catalog";

export const dynamic = "force-dynamic";

const EDITORIAL_FALLBACK_EVENTS = [
  {
    id: "editorial-1",
    title: "Meia Maratona de São Paulo",
    location: "São Paulo, SP",
    dateLabel: "14 dez 2026",
    photoCount: 8420,
    coverUrl: "/hero/running-marathon.jpg",
    href: "/eventos?q=Maratona",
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

const PHOTOGRAPHER_FEATURES = [
  {
    icon: CloudUpload,
    title: "Upload ultra-rápido em lote",
    description:
      "Envie milhares de fotos em minutos com retomada automática em caso de queda de sinal. Sem congelar a aba.",
  },
  {
    icon: ScanFace,
    title: "Busca facial integrada por evento",
    description:
      "Atletas encontram todas as próprias fotos em segundos enviando uma selfie, acelerando a conversão das galerias.",
  },
  {
    icon: ShieldCheck,
    title: "Marca d'água inteligente em lote",
    description:
      "Aplicação automática e segura nas prévias, com liberação imediata do arquivo original em alta logo após o Pix.",
  },
  {
    icon: Wallet,
    title: "Taxas transparentes e repasse ágil",
    description:
      "Acompanhe suas vendas em tempo real e receba direto na sua conta, sem burocracia.",
  },
];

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
  const [events, filtersMeta] = await Promise.all([
    listPublishedPublicEvents(q),
    listPublishedEventLocations(),
  ]);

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
          EDITORIAL_FALLBACK_EVENTS[idx % EDITORIAL_FALLBACK_EVENTS.length]
            .coverUrl,
        photoCount: ev.photoCount,
      }))
    : EDITORIAL_FALLBACK_EVENTS.map((item) => ({
        id: item.id,
        href: item.href,
        title: item.title,
        dateLabel: item.dateLabel,
        locationLabel: item.location,
        coverUrl: item.coverUrl,
        photoCount: item.photoCount,
      }));

  const featuredEvents = events.slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader activeRoute="home" />

      {/* Hero Section compacta para revelar Eventos em Destaque na base da viewport */}
      <section className="relative overflow-x-clip border-b border-border bg-card">
        <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
            {/* Coluna Esquerda: Título, Subtítulo, Busca + Botão de Selfie na mesma largura */}
            <div className="space-y-6 lg:col-span-6">
              <div className="space-y-3.5">
                <h1 className="text-[34px] font-bold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[48px] lg:text-[52px]">
                  Cada momento merece ser encontrado.
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Explore galerias oficiais de corridas, ciclismo e eventos
                  regionais sem cadastro obrigatório. Encontre suas fotos em
                  segundos e baixe o original em alta resolução na hora via Pix.
                </p>
              </div>

              {/* Barra de busca elevada + Botão de selfie alinhados na mesma largura */}
              <div className="space-y-3">
                <HeroSearchBar
                  defaultQuery={q ?? ""}
                  recentEvents={autocompleteItems}
                  isFallbackSuggestions={!hasRealEvents}
                />
                <HeroFaceSearchTrigger
                  availableModalities={filtersMeta.modalities}
                  availableCities={filtersMeta.cities}
                  datesByCity={filtersMeta.datesByCity}
                />
              </div>
            </div>

            {/* Coluna Direita: Vitrine Fotográfica Estática (Composição Editorial + Cards Flutuantes) */}
            <div
              aria-label="Prévia visual da plataforma MyFrame"
              className="relative lg:col-span-6"
            >
              {/* Glow radial sutil em #5844ED/10 ao fundo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle_at_center,rgba(88,68,237,0.12)_0%,rgba(88,68,237,0.04)_45%,transparent_72%)] blur-2xl"
              />

              <div className="relative mx-auto max-w-[560px] pb-7 pt-5 sm:px-4 sm:pb-8 sm:pt-6">
                {/* Grade assimétrica estática com 3 fotos esportivas */}
                <div className="grid grid-cols-12 items-start gap-3">
                  {/* Foto principal à esquerda (retrato esportivo) */}
                  <div className="relative z-10 col-span-7 mt-6 overflow-hidden rounded-2xl border-[3px] border-card bg-muted shadow-lg shadow-zinc-900/10 ring-1 ring-border/70 dark:shadow-black/40 sm:mt-8">
                    <div className="aspect-[4/5] w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/hero/running-marathon.jpg"
                        alt="Atleta cruzando a linha de chegada na Meia Maratona"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Coluna direita com 2 fotos secundárias empilhadas */}
                  <div className="col-span-5 flex flex-col gap-3">
                    <div className="relative overflow-hidden rounded-2xl border-[3px] border-card bg-muted shadow-lg shadow-zinc-900/10 ring-1 ring-border/70 dark:shadow-black/40">
                      <div className="aspect-square w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/hero/cycling-peloton.jpg"
                          alt="Ciclistas em prova de montanha"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>

                    <div className="relative overflow-hidden rounded-2xl border-[3px] border-card bg-muted shadow-lg shadow-zinc-900/10 ring-1 ring-border/70 dark:shadow-black/40">
                      <div className="aspect-square w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/hero/triathlon-finish.jpg"
                          alt="Triatleta celebrando na chegada"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Flutuante 1 — Topo esquerdo: Evento + fotos publicadas */}
                <div className="pointer-events-none absolute left-0 top-1 z-20 w-[205px] rounded-2xl border border-white/80 bg-white/95 p-3 shadow-xl shadow-zinc-900/12 backdrop-blur-md dark:border-white/15 dark:bg-zinc-900/92 dark:shadow-black/50 sm:left-0 sm:top-2 sm:w-[228px] sm:p-3.5">
                  <div className="flex items-start gap-2">
                    <Timer className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground sm:text-[13px]">
                        Meia Maratona de SP
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        21K • São Paulo
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 inline-flex w-full items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 tabular-nums dark:bg-emerald-950/70 dark:text-emerald-300">
                    <Check className="h-3 w-3 shrink-0" />
                    <span>8.420 fotos publicadas</span>
                  </div>
                </div>

                {/* Card Flutuante 2 — Meio esquerdo: Atleta #4082 */}
                <div className="pointer-events-none absolute bottom-16 left-0 z-20 flex items-center gap-2.5 rounded-2xl border border-white/80 bg-white/95 py-2 pl-2 pr-3.5 shadow-xl shadow-zinc-900/12 backdrop-blur-md dark:border-white/15 dark:bg-zinc-900/92 dark:shadow-black/50 sm:bottom-20 sm:left-0">
                  <div className="relative h-9 w-9 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/hero/running-marathon.jpg"
                      alt="Miniatura do atleta #4082"
                      className="h-9 w-9 rounded-full border border-border object-cover"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#5844ED] text-white ring-2 ring-white dark:ring-zinc-900">
                      <Camera className="h-2.5 w-2.5" />
                    </span>
                  </div>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-foreground">
                      Atleta <span className="font-mono">#4082</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      Ver 14 fotos
                    </p>
                  </div>
                </div>

                {/* Card Flutuante 3 — Meio direito: Fotógrafo Oficial */}
                <div className="pointer-events-none absolute bottom-[34%] right-0 z-20 hidden items-start gap-2 rounded-2xl border border-white/80 bg-white/95 px-3 py-2.5 shadow-xl shadow-zinc-900/12 backdrop-blur-md dark:border-white/15 dark:bg-zinc-900/92 dark:shadow-black/50 sm:flex">
                  <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-foreground">
                      Marcos Silva
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Fotógrafo Oficial
                    </p>
                  </div>
                </div>

                {/* Card Flutuante 4 — Base central: Original 4K via Pix (sem preço) */}
                <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 -translate-x-1/2 rounded-2xl border border-white/80 bg-white/95 px-4 py-3 shadow-xl shadow-zinc-900/14 backdrop-blur-md dark:border-white/15 dark:bg-zinc-900/92 dark:shadow-black/50">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/60 dark:text-amber-400">
                      <Zap className="h-4 w-4 fill-current" />
                    </span>
                    <div className="leading-tight">
                      <p className="whitespace-nowrap text-xs font-bold text-foreground sm:text-[13px]">
                        Original 4K
                      </p>
                      <p className="whitespace-nowrap text-[11px] text-muted-foreground">
                        Baixe na hora via Pix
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
              Galerias recentes com capa, data, cidade e entrega imediata em
              alta resolução.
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

        {/* Como Funciona — 3 Etapas Visuais com Mini-UI */}
        <section className="mt-16 border-t border-border pt-14 sm:mt-20 sm:pt-16">
          <div className="mb-8 max-w-2xl space-y-1.5">
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
              Da linha de chegada à foto original em minutos.
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Sem cadastro obrigatório e sem complicação. Seu momento eterno em
              3 etapas simples:
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Passo 01 */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-full border border-[#5844ED]/20 bg-[#5844ED]/8 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#5844ED] dark:text-[#a78bfa]">
                    PASSO 01
                  </span>
                  <span className="text-base font-bold text-foreground tabular-nums">
                    01
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold tracking-tight text-foreground">
                    Encontre suas fotos em segundos
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Busque pelo evento, filtre por horário aproximado, álbum ou
                    use o reconhecimento facial por selfie.
                  </p>
                </div>
              </div>

              {/* Mini-UI Passo 01 */}
              <div className="space-y-2.5 rounded-xl border border-border bg-background p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground">
                    <Search className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      Maratona de SP • São Paulo
                    </span>
                  </div>
                  <div className="relative h-8 w-8 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/hero/running-marathon.jpg"
                      alt="Selfie de busca"
                      className="h-8 w-8 rounded-lg border border-[#5844ED]/40 object-cover"
                    />
                    <span className="absolute -bottom-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#5844ED] text-white">
                      <ScanFace className="h-2.5 w-2.5" />
                    </span>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-md bg-[#5844ED]/10 px-2 py-1 text-[11px] font-medium text-[#5844ED] dark:text-[#a78bfa]">
                  <ScanFace className="h-3 w-3" />
                  <span>Reconhecimento facial ativo</span>
                </div>

                <div className="relative grid grid-cols-3 gap-1.5">
                  {[
                    "/hero/running-marathon.jpg",
                    "/hero/cycling-peloton.jpg",
                    "/hero/triathlon-finish.jpg",
                  ].map((src, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={src}
                      src={src}
                      alt={`Resultado ${idx + 1}`}
                      className="aspect-[4/5] w-full rounded-lg border border-border object-cover"
                    />
                  ))}
                  <div className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center">
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 shadow-sm tabular-nums dark:border-emerald-900 dark:bg-zinc-900/95 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      14 fotos encontradas
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Passo 02 */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-full border border-[#5844ED]/20 bg-[#5844ED]/8 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#5844ED] dark:text-[#a78bfa]">
                    PASSO 02
                  </span>
                  <span className="text-base font-bold text-foreground tabular-nums">
                    02
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold tracking-tight text-foreground">
                    Escolha sem cadastro obrigatório
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Compare as prévias em tela cheia no Photo Viewer, adicione
                    ao carrinho em 1 clique e pague apenas pelas fotos que amar.
                  </p>
                </div>
              </div>

              {/* Mini-UI Passo 02 */}
              <div className="relative overflow-hidden rounded-xl border border-border bg-background">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/hero/cycling-peloton.jpg"
                  alt="Visualização no Photo Viewer"
                  className="aspect-[16/11] w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

                <div className="absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between gap-2 text-[11px] font-medium">
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-zinc-900 shadow-xs">
                    <ZoomIn className="h-3 w-3" />
                    Zoom 100%
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-zinc-900 shadow-xs">
                    <Images className="h-3 w-3" />
                    Comparar prévias
                  </span>
                </div>

                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-col items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-zinc-900 shadow-md tabular-nums">
                    <ShoppingCart className="h-3.5 w-3.5 text-[#5844ED]" />
                    Adicionar ao carrinho (R$ 24,90)
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#09090b]/85 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs tabular-nums">
                    Carrinho: 2 fotos • R$ 49,80
                  </span>
                </div>
              </div>
            </div>

            {/* Passo 03 */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-full border border-[#5844ED]/20 bg-[#5844ED]/8 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#5844ED] dark:text-[#a78bfa]">
                    PASSO 03
                  </span>
                  <span className="text-base font-bold text-foreground tabular-nums">
                    03
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold tracking-tight text-foreground">
                    Pix instantâneo e download na hora
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Confirmou o Pix, os arquivos originais em alta resolução
                    (4K) e sem marca d&apos;água são liberados na hora, direto
                    no celular.
                  </p>
                </div>
              </div>

              {/* Mini-UI Passo 03 */}
              <div className="space-y-2.5 rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-xs font-semibold text-foreground tabular-nums">
                  <span className="inline-flex items-center gap-2">
                    <Zap className="h-3.5 w-3.5 text-[#5844ED]" />
                    Pagamento Pix Aprovado • R$ 49,80
                  </span>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                </div>

                <div className="flex h-10 items-center justify-center gap-2 rounded-lg bg-[#5844ED] px-3 text-xs font-semibold text-white">
                  <Download className="h-3.5 w-3.5" />
                  <span>Baixar Original (Alta Resolução • 4K)</span>
                </div>

                <div className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-[11px] text-muted-foreground tabular-nums">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>2 fotos sem marca d&apos;água • Prontas (14,2 MB)</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Para Fotógrafos Profissionais — 2 Colunas Editorial com Mockup do Painel */}
        <section className="mt-16 overflow-hidden rounded-3xl border border-border bg-card p-6 sm:mt-20 sm:p-10 lg:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Coluna Esquerda: Proposta + 4 Diferenciais + CTAs */}
            <div className="space-y-6 lg:col-span-6">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5844ED]/25 bg-[#5844ED]/8 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#5844ED] uppercase dark:text-[#a78bfa]">
                  <Camera className="h-3.5 w-3.5" />
                  Para Fotógrafos Profissionais
                </span>
                <h2 className="text-2xl font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-3xl lg:text-4xl">
                  Publique milhares de fotos sem travar o navegador.
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  A plataforma feita de fotógrafo para fotógrafo. Suba eventos
                  inteiros de uma vez, venda via Pix e receba direto na conta.
                </p>
              </div>

              <ul className="space-y-4">
                {PHOTOGRAPHER_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <li key={feat.title} className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#5844ED]/20 bg-[#5844ED]/8 text-[#5844ED] dark:text-[#a78bfa]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                          {feat.title}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {feat.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <Link
                  href="/cadastro-fotografo"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#5844ED] px-6 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#7C3AED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5844ED] focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                >
                  Cadastrar como fotógrafo
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/fotografo"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors duration-150 ease-out hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                >
                  Acessar painel
                </Link>
              </div>
            </div>

            {/* Coluna Direita: Mockup Visual do Painel do Fotógrafo */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-border bg-background p-4 shadow-xl shadow-zinc-900/5 dark:shadow-black/30 sm:p-5">
                {/* Barra superior do mockup */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <p className="text-xs font-semibold text-foreground sm:text-sm">
                    Painel do Fotógrafo • Marcos Silva
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Conectado
                    </span>
                    <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-semibold text-foreground tabular-nums">
                      Vendas hoje: R$ 1.480,00
                    </span>
                  </div>
                </div>

                {/* Progresso de Upload em Lote */}
                <div className="mt-3.5 space-y-2.5 rounded-xl border border-border bg-card p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5844ED] text-white">
                      <CloudUpload className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
                        Enviando: Meia Maratona de SP (4.250 fotos)
                      </p>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div className="h-full w-[84%] rounded-full bg-[#5844ED]" />
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                        84% • 3.570 de 4.250 enviadas
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium tabular-nums">
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      <Zap className="h-3 w-3" />
                      12,4 MB/s
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Retomada automática ativa
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-muted-foreground">
                      0 falhas
                    </span>
                  </div>
                </div>

                {/* Grade de prévias */}
                <div className="relative mt-3.5 grid grid-cols-3 gap-2">
                  {[
                    {
                      src: "/hero/running-marathon.jpg",
                      tag: "[myframe preview]",
                    },
                    {
                      src: "/hero/cycling-peloton.jpg",
                      tag: "Ciclismo",
                    },
                    {
                      src: "/hero/triathlon-finish.jpg",
                      tag: "Triathlon",
                    },
                  ].map((item) => (
                    <div
                      key={item.src}
                      className="relative overflow-hidden rounded-xl border border-border bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.src}
                        alt={item.tag}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                        {item.tag}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-center rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground tabular-nums">
                  1.240 fotos indexadas • 42 vendas realizadas
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
