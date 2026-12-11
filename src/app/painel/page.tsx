import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  FolderKanban,
  Image as ImageIcon,
  Plus,
  UploadCloud,
} from "lucide-react";
import { PhotographerHeader } from "@/components/photographer-header";
import { PhotographerPaymentsPanel } from "@/components/photographer-payments-panel";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { env } from "@/lib/env";
import { getSessionPhotographerOrAdmin } from "@/modules/auth";
import { listPhotographerEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

const statusMap = {
  pending_approval: { label: "Aguardando aprovação", variant: "warning" as const },
  active: { label: "Ativo", variant: "success" as const },
  suspended: { label: "Suspenso", variant: "destructive" as const },
};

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

export default async function PainelFotografoPage({
  searchParams,
}: {
  searchParams: Promise<{ photographerId?: string }>;
}) {
  const { photographerId } = await searchParams;
  const { session, profile, isAdminGlobalView } =
    await getSessionPhotographerOrAdmin(photographerId);

  if (!profile) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <PhotographerHeader activeRoute="dashboard" />
        <main className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6">
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="Nenhum fotógrafo cadastrado ainda"
            description="Use a Central de Visão Global do Admin para acompanhar novos cadastros assim que existirem."
            action={
              <Link
                href="/admin/visao-global"
                className="inline-flex h-11 items-center rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90"
              >
                Voltar para Visão Global
              </Link>
            }
          />
        </main>
      </div>
    );
  }

  const badge =
    statusMap[profile.status as keyof typeof statusMap] ??
    statusMap.pending_approval;

  const events =
    profile.status === "active" || isAdminGlobalView
      ? await listPhotographerEvents(profile.id)
      : [];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PhotographerHeader activeRoute="dashboard" />

      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
                Painel do Fotógrafo
              </h1>
              {isAdminGlobalView && (
                <Badge variant="default">Visão Global (Admin)</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {isAdminGlobalView
                ? `Inspecionando estúdio: ${profile.displayName} · `
                : `${session.user.name} · `}
              <span className="font-mono text-xs">{session.user.email}</span>
            </p>
          </div>

          {profile.status === "active" && (
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Link
                href="/painel/eventos"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-4 text-xs font-medium text-foreground transition-colors duration-150 ease-out hover:bg-accent sm:h-10 sm:flex-initial"
              >
                <FolderKanban className="h-4 w-4" />
                Gerenciar eventos
              </Link>
              <Link
                href="/painel/eventos/novo"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 sm:h-10 sm:flex-initial"
              >
                <Plus className="h-4 w-4" />
                Novo evento
              </Link>
            </div>
          )}
        </div>

        {/* Status do Perfil */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-lg">{profile.displayName}</CardTitle>
              <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
            <CardDescription>
              Slug público:{" "}
              <code className="font-mono text-foreground">/{profile.slug}</code>{" "}
              · {profile.city || "-"}/{profile.state || "-"} · Comissão:{" "}
              <span className="font-mono text-foreground tabular-nums">
                {(profile.commissionRateBps / 100).toFixed(2)}%
              </span>{" "}
              + taxa do gateway
            </CardDescription>
          </CardHeader>

          {profile.status !== "active" && (
            <CardContent>
              {profile.status === "pending_approval" && (
                <div className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-subtle p-4 text-xs text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">
                      Cadastro aguardando aprovação do administrador
                    </p>
                    <p className="mt-1 text-foreground/85">
                      Assim que sua conta for aprovada em{" "}
                      <code className="font-mono">/admin</code>, você poderá
                      criar eventos, conectar o Mercado Pago e enviar galerias
                      em lote.
                    </p>
                  </div>
                </div>
              )}
              {profile.status === "suspended" && (
                <div className="flex items-start gap-2.5 rounded-lg border border-error-border bg-error-subtle p-4 text-xs text-error">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Sua conta está suspensa. Entre em contato com o suporte.
                  </span>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {profile.status === "active" && (
          <>
            <PhotographerPaymentsPanel
              paymentProvider={env.PAYMENT_PROVIDER}
              mpConnected={Boolean(profile.mpUserId && profile.mpAccessTokenEnc)}
              mpUserId={profile.mpUserId}
            />

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Eventos recentes</h2>
                  <p className="text-xs text-muted-foreground">
                    Acesse rapidamente a gestão de subálbuns ou o upload em lote.
                  </p>
                </div>
                <Link
                  href="/painel/eventos"
                  className="inline-flex min-h-9 items-center text-xs font-medium text-primary tabular-nums transition-colors duration-150 ease-out hover:underline"
                >
                  Ver todos ({events.length})
                </Link>
              </div>

              {events.length === 0 ? (
                <EmptyState
                  icon={<FolderKanban className="h-5 w-5" />}
                  title="Você ainda não criou nenhum evento"
                  description="Crie seu primeiro evento para organizar subálbuns, enviar fotos em lote e começar a vender."
                  action={
                    <Link
                      href="/painel/eventos/novo"
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90"
                    >
                      <Plus className="h-4 w-4" />
                      Novo evento
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {events.slice(0, 6).map((ev) => {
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
                          <CardDescription className="text-xs">
                            {ev.locationCity}/{ev.locationState} ·{" "}
                            <span className="font-mono font-semibold text-primary tabular-nums">
                              {formatCurrency(ev.defaultPhotoPriceCents)}
                            </span>
                            {ev.isPrivate ? " · Privado" : ""}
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
                              {ev._count.albums} álbuns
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
                              Gerenciar
                            </Link>
                            <Link
                              href={`/painel/eventos/${ev.id}/upload`}
                              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 sm:h-9"
                            >
                              <UploadCloud className="h-3.5 w-3.5" />
                              Upload
                            </Link>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
