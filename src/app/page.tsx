import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Images,
  MapPin,
  ScanFace,
  Search,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { EventCard, FeaturedEventCard } from "@/components/event-card";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { listPublishedPublicEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

const QUICK_MODALIDADES = ["Corrida", "Maratona", "Ciclismo", "MTB", "Triathlon"];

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

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const events = await listPublishedPublicEvents(q);

  const coverEvents = events.filter((ev) => Boolean(ev.coverUrl)).slice(0, 3);
  const totalPhotos = events.reduce((acc, ev) => acc + ev.photoCount, 0);
  const distinctPhotographers = new Set(events.map((ev) => ev.photographerName)).size;
  const quickCities = Array.from(new Set(events.map((ev) => ev.locationCity)))
    .filter(Boolean)
    .slice(0, 3);

  const showFeaturedLayout = !q && events.length > 0;
  const featuredEvent = showFeaturedLayout ? events[0] : null;
  const gridEvents = showFeaturedLayout ? events.slice(1) : events;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader activeRoute="home" />

      {/* Hero Editorial em 2 Colunas com Fotografia Real */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Coluna Editorial + Busca */}
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Marketplace brasileiro de fotografia de eventos
              </div>

              <h1 className="font-serif text-[34px] font-semibold leading-[1.12] tracking-[-0.025em] text-foreground sm:text-[52px]">
                Cada momento merece ser encontrado.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Explore galerias oficiais de corridas, ciclismo e eventos regionais
                sem cadastro obrigatório. Encontre suas fotos em segundos e baixe o
                original em alta resolução na hora via Pix.
              </p>

              {/* Barra de busca unificada */}
              <form
                action="/eventos"
                method="GET"
                className="flex flex-col gap-2 rounded-xl border border-input bg-background p-1.5 transition-colors duration-150 ease-out focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20 sm:flex-row sm:items-center"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    name="q"
                    defaultValue={q ?? ""}
                    placeholder="Buscar por evento, cidade ou modalidade..."
                    className="h-11 w-full rounded-lg bg-transparent pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Encontrar fotos
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Chips rápidos */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">Explorar:</span>
                {quickCities.map((city) => (
                  <Link
                    key={`city-${city}`}
                    href={`/eventos?city=${encodeURIComponent(city)}`}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-foreground transition-colors duration-150 ease-out hover:border-primary/40 hover:bg-secondary"
                  >
                    <MapPin className="h-3 w-3 text-primary" />
                    {city}
                  </Link>
                ))}
                {QUICK_MODALIDADES.slice(0, Math.max(3, 5 - quickCities.length)).map(
                  (mod) => (
                    <Link
                      key={mod}
                      href={`/eventos?q=${encodeURIComponent(mod)}`}
                      className="inline-flex min-h-8 items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors duration-150 ease-out hover:border-primary/40 hover:text-foreground"
                    >
                      {mod}
                    </Link>
                  ),
                )}
              </div>

              {/* Métricas / Prova social sutil */}
              <div className="grid grid-cols-3 gap-4 border-t border-border pt-5 sm:max-w-lg">
                <div>
                  <p className="font-mono text-lg font-semibold text-foreground tabular-nums sm:text-xl">
                    {events.length}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {events.length === 1 ? "Evento ativo" : "Eventos ativos"}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-foreground tabular-nums sm:text-xl">
                    {totalPhotos.toLocaleString("pt-BR")}
                  </p>
                  <p className="text-xs text-muted-foreground">Fotos em alta</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-foreground tabular-nums sm:text-xl">
                    {distinctPhotographers}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {distinctPhotographers === 1 ? "Fotógrafo" : "Fotógrafos"}
                  </p>
                </div>
              </div>
            </div>

            {/* Coluna Direita — Mosaico Fotográfico Editorial */}
            <div className="lg:col-span-5">
              {coverEvents.length > 0 ? (
                <div className="grid grid-cols-12 gap-3">
                  {/* Foto principal do mosaico */}
                  <Link
                    href={`/eventos/${coverEvents[0].slug}`}
                    className={`group relative overflow-hidden rounded-2xl border border-border bg-muted ${
                      coverEvents.length === 1
                        ? "col-span-12 aspect-[4/3]"
                        : "col-span-12 aspect-[16/10] sm:col-span-12"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverEvents[0].coverUrl!}
                      alt={coverEvents[0].title}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#09090b]/85 via-[#09090b]/35 to-transparent" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-zinc-300">
                          {coverEvents[0].locationCity}/{coverEvents[0].locationState}
                        </p>
                        <p className="truncate font-serif text-base font-semibold leading-tight">
                          {coverEvents[0].title}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 font-mono text-[11px] font-medium backdrop-blur-xs tabular-nums">
                        {coverEvents[0].photoCount} fotos
                      </span>
                    </div>
                  </Link>

                  {/* Fotos secundárias do mosaico */}
                  {coverEvents.slice(1, 3).map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/eventos/${ev.slug}`}
                      className={`group relative overflow-hidden rounded-xl border border-border bg-muted ${
                        coverEvents.length === 2
                          ? "col-span-12 aspect-[21/9]"
                          : "col-span-6 aspect-[4/3]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ev.coverUrl!}
                        alt={ev.title}
                        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#09090b]/80 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3 text-white">
                        <p className="truncate text-xs font-medium">{ev.title}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-border bg-secondary/50 p-6 sm:p-8">
                  <div className="space-y-4">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Camera className="h-5 w-5" />
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-foreground">
                      Vitrine pronta para o próximo evento
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Assim que os fotógrafos publicarem galerias, as capas dos
                      eventos aparecem aqui em destaque.
                    </p>
                    <ul className="space-y-2.5 pt-2 text-xs text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-primary" />
                        <span>Pix instantâneo com liberação automática</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Camera className="h-4 w-4 text-primary" />
                        <span>Originais em alta resolução sem marca d&apos;água</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span>Conformidade LGPD e remoção prioritária</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Eventos em Destaque */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {q ? `Resultados para "${q}"` : "Galerias publicadas"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Eventos fotografados recentemente por profissionais credenciados.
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

        {events.length === 0 ? (
          <EmptyState
            icon={<Camera className="h-5 w-5" />}
            title="Nenhum evento público encontrado"
            description={
              q
                ? `Não localizamos galerias para "${q}". Tente outro termo ou explore todos os eventos disponíveis.`
                : "Nenhuma galeria pública publicada no momento. Volte em breve ou explore a descoberta."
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
          <div className="space-y-6">
            {featuredEvent && <FeaturedEventCard event={featuredEvent} />}

            {gridEvents.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {gridEvents.map((ev) => (
                  <EventCard key={ev.id} event={ev} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Como Funciona (Ritmo Editorial 01 / 02 / 03) */}
        <section className="mt-16 border-t border-border pt-14 sm:mt-20 sm:pt-16">
          <div className="mb-8 max-w-2xl space-y-1.5">
            <Badge variant="secondary">Simples e direto</Badge>
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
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
                    <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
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
              <h2 className="font-serif text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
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
