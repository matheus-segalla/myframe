import Link from "next/link";
import { CalendarDays, Camera, MapPin, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <Camera className="h-5 w-5 text-primary" />
            <span>MyFrame</span>
          </Link>

          <nav className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              href="/cadastro-fotografo"
              className="text-muted-foreground hover:text-foreground"
            >
              Sou fotógrafo
            </Link>
            <Link
              href="/fotografo"
              className="text-muted-foreground hover:text-foreground"
            >
              Painel
            </Link>
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              Entrar
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <section className="space-y-4">
          <div className="space-y-2">
            <Badge variant="secondary">Fotografia Regional de Eventos</Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Encontre as fotos do seu evento
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Navegue pelas galerias por subálbum ou faixa de horário e receba
              suas imagens em alta resolução sem marca d&apos;água.
            </p>
          </div>

          <form action="/" method="GET" className="flex max-w-md gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                name="q"
                defaultValue={q || ""}
                placeholder="Buscar por evento ou cidade..."
                className="flex h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              Buscar
            </button>
          </form>
        </section>

        <section className="space-y-4">
          {events.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                {q
                  ? `Nenhum evento publicado encontrado para "${q}".`
                  : "Nenhum evento publicado ainda. Fotógrafos aprovados podem publicar eventos no Painel."}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <Link key={ev.id} href={`/eventos/${ev.slug}`} className="group">
                  <Card className="h-full overflow-hidden transition-shadow group-hover:shadow-md">
                    <div className="aspect-[16/10] w-full overflow-hidden bg-secondary">
                      {ev.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={ev.coverUrl}
                          alt={ev.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                          Sem fotos publicadas ainda
                        </div>
                      )}
                    </div>
                    <CardHeader className="pb-3">
                      <CardTitle className="line-clamp-2 text-lg">
                        {ev.title}
                      </CardTitle>
                      <CardDescription>
                        Por {ev.photographerName} ·{" "}
                        {formatBrl(ev.defaultPhotoPriceCents)} / foto
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {ev.locationCity}/{ev.locationState}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {new Date(ev.eventDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </span>
                      <span>{ev.photoCount} fotos</span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border bg-card py-6 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-4 px-4">
          <Link href="/api/health" className="underline hover:text-foreground">
            Status do sistema (/api/health)
          </Link>
          <Link href="/admin" className="underline hover:text-foreground">
            Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
