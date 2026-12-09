import Link from "next/link";
import { CalendarDays, FolderKanban, Image as ImageIcon, Plus } from "lucide-react";
import { PhotographerPaymentsPanel } from "@/components/photographer-payments-panel";
import { SignOutButton } from "@/components/sign-out-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { env } from "@/lib/env";
import { getSessionPhotographer } from "@/modules/auth";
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

export default async function PhotographerDashboardPage() {
  const { session, profile } = await getSessionPhotographer();
  const badge =
    statusMap[profile.status as keyof typeof statusMap] ??
    statusMap.pending_approval;

  const events =
    profile.status === "active"
      ? await listPhotographerEvents(profile.id)
      : [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Área do Fotógrafo</h1>
          <p className="text-sm text-muted-foreground">
            Conectado como {session.user.name} ({session.user.email})
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm underline">
            Início
          </Link>
          <SignOutButton />
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{profile.displayName}</CardTitle>
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </div>
          <CardDescription>
            Slug público: <code>/{profile.slug}</code> · {profile.city || "-"}/
            {profile.state || "-"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            <strong>Comissão configurada:</strong>{" "}
            {(profile.commissionRateBps / 100).toFixed(2)}% + taxa do gateway
            paga pelo fotógrafo
          </p>
          {profile.status === "pending_approval" && (
            <p className="rounded-md bg-amber-50 p-3 text-amber-800">
              Seu cadastro está aguardando aprovação do administrador. Assim que
              for aprovado em <code>/admin</code>, você poderá criar eventos e
              subir galerias.
            </p>
          )}
          {profile.status === "suspended" && (
            <p className="rounded-md bg-red-50 p-3 text-red-800">
              Sua conta está suspensa. Entre em contato com o suporte.
            </p>
          )}
        </CardContent>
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
              <h2 className="text-xl font-semibold">Meus Eventos</h2>
              <p className="text-sm text-muted-foreground">
                Crie eventos, organize subálbuns e envie fotos em massa.
              </p>
            </div>
            <Link
              href="/fotografo/eventos/novo"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Criar novo evento
            </Link>
          </div>

          {events.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Você ainda não criou nenhum evento. Clique em{" "}
                <strong>Criar novo evento</strong> para começar.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {events.map((ev) => {
                const evBadge =
                  eventStatusLabels[ev.status] ?? eventStatusLabels.draft;
                return (
                  <Card key={ev.id} className="flex flex-col justify-between">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-lg">{ev.title}</CardTitle>
                        <Badge variant={evBadge.variant}>{evBadge.label}</Badge>
                      </div>
                      <CardDescription>
                        {ev.locationCity}/{ev.locationState} ·{" "}
                        {formatCurrency(ev.defaultPhotoPriceCents)} / foto
                        {ev.isPrivate ? " · Privado (com senha)" : ""}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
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

                      <Link
                        href={`/fotografo/eventos/${ev.id}`}
                        className="inline-flex h-9 w-full items-center justify-center rounded-md border border-border bg-card px-3 text-sm font-medium hover:bg-accent"
                      >
                        Gerenciar subálbuns e upload
                      </Link>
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
  );
}
