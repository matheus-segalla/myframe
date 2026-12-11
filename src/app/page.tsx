import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  MapPin,
  Search,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { listPublishedPublicEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const events = await listPublishedPublicEvents(q);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader activeRoute="home" />

      {/* Hero Editorial */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-20">
          <div className="max-w-3xl space-y-6">
            <Badge variant="secondary">
              Marketplace Regional de Fotografia
            </Badge>

            <h1 className="font-serif text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-[52px]">
              Cada momento merece ser encontrado.
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Explore galerias de corridas, ciclismo e eventos regionais sem
              cadastro obrigatório. Filtre por subálbum ou horário exato da
              largada e baixe o original em alta resolução na hora via Pix.
            </p>

            {/* Busca rápida */}
            <form
              action="/eventos"
              method="GET"
              className="flex flex-col gap-3 pt-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Buscar por nome do evento, cidade ou modalidade..."
                  className="h-12 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm text-foreground transition-colors duration-150 ease-out placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
              >
                Encontrar minhas fotos
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Pilares rápidos */}
            <div className="grid grid-cols-1 gap-3 pt-3 text-xs text-muted-foreground sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 shrink-0 text-primary" />
                <span>Pix instantâneo com liberação automática</span>
              </div>
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 shrink-0 text-primary" />
                <span>Originais em alta resolução sem marca d&apos;água</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                <span>Conformidade LGPD e remoção prioritária</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Eventos em Destaque */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {q ? `Resultados para "${q}"` : "Eventos em destaque"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Galerias publicadas recentemente por fotógrafos credenciados.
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <Link
                key={ev.id}
                href={`/eventos/${ev.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors duration-150 ease-out hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                  {ev.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={ev.coverUrl}
                      alt={ev.title}
                      className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                      Capa em processamento
                    </div>
                  )}
                  <div className="absolute right-3 top-3">
                    <Badge
                      variant="secondary"
                      className="border-border/80 bg-card/90 text-foreground backdrop-blur-xs tabular-nums"
                    >
                      {ev.photoCount} {ev.photoCount === 1 ? "foto" : "fotos"}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold leading-snug text-foreground transition-colors duration-150 ease-out group-hover:text-primary sm:text-lg">
                      {ev.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {new Date(ev.eventDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {ev.locationCity}/{ev.locationState}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                    <span className="truncate text-muted-foreground">
                      Por{" "}
                      <strong className="font-medium text-foreground">
                        {ev.photographerName}
                      </strong>
                    </span>
                    <span className="font-mono font-semibold text-primary tabular-nums">
                      {formatBrl(ev.defaultPhotoPriceCents)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Chamada para Fotógrafos */}
        <section className="mt-16 rounded-xl border border-border bg-card p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl space-y-2.5">
              <Badge variant="success">Para Fotógrafos</Badge>
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Publique milhares de fotos sem travar o navegador.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Upload em lote com retomada automática, marca d&apos;água
                queimada nos pixels, checkout mobile ultra-rápido e repasse
                direto via Pix Split.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/cadastro-fotografo"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Cadastrar como fotógrafo
              </Link>
              <Link
                href="/fotografo"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors duration-150 ease-out hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
