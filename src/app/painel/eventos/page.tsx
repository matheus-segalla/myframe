import Link from "next/link";
import {
  CalendarDays,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Lock,
  Plus,
  UploadCloud,
} from "lucide-react";
import { PhotographerHeader } from "@/components/photographer-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionPhotographerOrAdmin } from "@/modules/auth";
import { listPhotographerEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

const eventStatusLabels: Record<
  string,
  { label: string; variant: "secondary" | "success" | "warning" | "destructive" }
> = {
  draft: { label: "Rascunho", variant: "secondary" },
  published: { label: "Publicado", variant: "success" },
  archived: { label: "Arquivado", variant: "warning" },
  removed: { label: "Removido", variant: "destructive" },
};

function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function PainelEventosPage({
  searchParams,
}: {
  searchParams: Promise<{ photographerId?: string }>;
}) {
  const { photographerId } = await searchParams;
  const { profile, isAdminGlobalView } =
    await getSessionPhotographerOrAdmin(photographerId);

  if (!profile) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <PhotographerHeader activeRoute="events" />
        <main className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6">
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="Nenhum perfil de fotógrafo encontrado"
            description="Não encontramos um perfil de fotógrafo vinculado para exibir eventos."
          />
        </main>
      </div>
    );
  }

  const events =
    profile.status === "active" || isAdminGlobalView
      ? await listPhotographerEvents(profile.id)
      : [];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PhotographerHeader activeRoute="events" />

      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
              Gerenciamento de Eventos
            </h1>
            <p className="text-sm text-muted-foreground">
              Crie galerias, configure preço único, subálbuns e privacidade
              com retenção padrão de 90 dias.
            </p>
          </div>
          {profile.status === "active" && (
            <Link
              href="/painel/eventos/novo"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 sm:h-10 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Criar novo evento
            </Link>
          )}
        </div>

        {profile.status !== "active" && !isAdminGlobalView ? (
          <EmptyState
            icon={<Lock className="h-5 w-5" />}
            title="Conta aguardando ativação"
            description="Sua conta precisa estar ativa para criar e gerenciar eventos na plataforma."
          />
        ) : events.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="Nenhum evento cadastrado ainda"
            description="Crie seu primeiro evento para configurar subálbuns, preço único e enviar sua cobertura fotográfica."
            action={
              profile.status === "active" ? (
                <Link
                  href="/painel/eventos/novo"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4" />
                  Criar novo evento
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => {
              const evBadge =
                eventStatusLabels[ev.status] ?? eventStatusLabels.draft;
              return (
                <Card
                  key={ev.id}
                  className="flex flex-col justify-between transition-colors duration-150 ease-out hover:border-primary/50"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base leading-snug">
                        {ev.title}
                      </CardTitle>
                      <Badge variant={evBadge.variant}>{evBadge.label}</Badge>
                    </div>
                    <CardDescription className="flex flex-wrap items-center gap-2 text-xs">
                      <span>
                        {ev.locationCity}/{ev.locationState}
                      </span>
                      <span>·</span>
                      <span className="font-mono font-semibold text-primary tabular-nums">
                        {formatCurrency(ev.defaultPhotoPriceCents)}
                      </span>
                      {ev.isPrivate && (
                        <span className="inline-flex items-center gap-1 text-warning">
                          <Lock className="h-3 w-3" />
                          Privado
                        </span>
                      )}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {new Date(ev.eventDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FolderKanban className="h-3.5 w-3.5" />
                        {ev._count.albums} subálbuns
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ImageIcon className="h-3.5 w-3.5" />
                        {ev._count.photos} fotos
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                      <Link
                        href={`/painel/eventos/${ev.id}`}
                        className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors duration-150 ease-out hover:bg-accent sm:h-9"
                      >
                        Subálbuns & Config
                      </Link>
                      <Link
                        href={`/painel/eventos/${ev.id}/upload`}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 sm:h-9"
                      >
                        <UploadCloud className="h-3.5 w-3.5" />
                        Upload em lote
                      </Link>
                    </div>

                    {ev.status === "published" && (
                      <Link
                        href={`/eventos/${ev.slug}`}
                        className="inline-flex min-h-9 items-center gap-1 text-xs text-primary transition-colors duration-150 ease-out hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir galeria pública
                      </Link>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
