import Link from "next/link";
import {
  Camera,
  DollarSign,
  ExternalLink,
  Eye,
  FolderKanban,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/modules/auth";

export const dynamic = "force-dynamic";

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const statusBadgeMap: Record<
  string,
  { label: string; variant: "secondary" | "success" | "warning" | "destructive" }
> = {
  active: { label: "Ativo", variant: "success" },
  pending_approval: { label: "Pendente", variant: "warning" },
  suspended: { label: "Suspenso", variant: "destructive" },
  published: { label: "Publicado", variant: "success" },
  draft: { label: "Rascunho", variant: "secondary" },
  archived: { label: "Arquivado", variant: "warning" },
  removed: { label: "Removido", variant: "destructive" },
};

export default async function AdminGlobalViewPage() {
  const session = await requireAdmin();

  const [
    photographersCount,
    activePhotographersCount,
    eventsCount,
    publishedEventsCount,
    readyPhotosCount,
    paidOrdersAgg,
    openTakedownsCount,
    photographers,
    events,
  ] = await Promise.all([
    prisma.photographerProfile.count(),
    prisma.photographerProfile.count({ where: { status: "active" } }),
    prisma.event.count({ where: { deletedAt: null } }),
    prisma.event.count({ where: { deletedAt: null, status: "published" } }),
    prisma.photo.count({ where: { deletedAt: null, status: "ready" } }),
    prisma.order.aggregate({
      where: { status: "paid" },
      _count: { _all: true },
      _sum: {
        totalCents: true,
        platformFeeCents: true,
      },
    }),
    prisma.removalRequest.count({
      where: { status: { in: ["pending", "in_review"] } },
    }),
    prisma.photographerProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        _count: {
          select: {
            events: { where: { deletedAt: null } },
            orders: { where: { status: "paid" } },
          },
        },
      },
    }),
    prisma.event.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        photographer: { select: { id: true, displayName: true } },
        _count: {
          select: {
            photos: { where: { deletedAt: null } },
            orders: { where: { status: "paid" } },
          },
        },
      },
    }),
  ]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Eye className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg font-semibold tracking-tight">
                  Visão Global (Admin)
                </span>
                <Badge variant="default">Exclusivo Admin</Badge>
              </div>
              <p className="font-mono text-[11px] text-muted-foreground">
                Conectado como {session.user.name || session.user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <Link
              href="/admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Moderação Admin
            </Link>
            <Link
              href="/painel"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Painel Fotógrafo
            </Link>
            <Link
              href="/"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Vitrine Pública
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6">
        {/* KPIs Globais */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Fotógrafos</span>
                <Users className="h-4 w-4 text-primary" />
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {photographersCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {activePhotographersCount} ativos na plataforma
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Eventos</span>
                <FolderKanban className="h-4 w-4 text-primary" />
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {eventsCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {publishedEventsCount} publicados na vitrine
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Fotos Prontas</span>
                <Camera className="h-4 w-4 text-primary" />
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {readyPhotosCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Processadas com marca d&apos;água
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Receita Paga</span>
                <DollarSign className="h-4 w-4 text-primary" />
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {formatBrl(paidOrdersAgg._sum.totalCents ?? 0)}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {paidOrdersAgg._count._all} pedidos · Comissão{" "}
              {formatBrl(paidOrdersAgg._sum.platformFeeCents ?? 0)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Remoções LGPD</span>
                <ShieldAlert className="h-4 w-4 text-primary" />
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {openTakedownsCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Solicitações pendentes/em análise
            </CardContent>
          </Card>
        </section>

        {/* Todos os Fotógrafos */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Visão Global de Fotógrafos ({photographers.length})
            </CardTitle>
            <CardDescription>
              Inspecione o painel de eventos de qualquer fotógrafo cadastrado.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 pr-4 font-medium">Fotógrafo / Estúdio</th>
                  <th className="py-2.5 pr-4 font-medium">E-mail</th>
                  <th className="py-2.5 pr-4 font-medium">Local</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Eventos</th>
                  <th className="py-2.5 pr-4 font-medium">Vendas</th>
                  <th className="py-2.5 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {photographers.map((p) => {
                  const st = statusBadgeMap[p.status] ?? {
                    label: p.status,
                    variant: "secondary" as const,
                  };
                  return (
                    <tr key={p.id} className="hover:bg-secondary/40">
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {p.displayName}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">
                        {p.user.email}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {[p.city, p.state].filter(Boolean).join("/") || "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                      <td className="py-3 pr-4 tabular-nums">
                        {p._count.events}
                      </td>
                      <td className="py-3 pr-4 tabular-nums">
                        {p._count.orders}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/painel?photographerId=${p.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                        >
                          <Eye className="h-3.5 w-3.5 text-primary" />
                          Ver painel
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Todos os Eventos (incluindo rascunhos/privados/arquivados) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Visão Global de Eventos ({events.length})
            </CardTitle>
            <CardDescription>
              Acesso irrestrito do administrador a eventos publicados, rascunhos,
              privados e arquivados.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 pr-4 font-medium">Evento</th>
                  <th className="py-2.5 pr-4 font-medium">Fotógrafo</th>
                  <th className="py-2.5 pr-4 font-medium">Data</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Fotos</th>
                  <th className="py-2.5 pr-4 font-medium">Pedidos</th>
                  <th className="py-2.5 font-medium text-right">Inspeção</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {events.map((ev) => {
                  const st = statusBadgeMap[ev.status] ?? {
                    label: ev.status,
                    variant: "secondary" as const,
                  };
                  return (
                    <tr key={ev.id} className="hover:bg-secondary/40">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-foreground">
                          {ev.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {ev.locationCity}/{ev.locationState}
                          {ev.isPrivate ? " · Privado" : ""}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {ev.photographer.displayName}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-muted-foreground">
                        {new Date(ev.eventDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                      <td className="py-3 pr-4 tabular-nums">
                        {ev._count.photos}
                      </td>
                      <td className="py-3 pr-4 tabular-nums">
                        {ev._count.orders}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/eventos/${ev.slug}`}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                          >
                            <ExternalLink className="h-3 w-3 text-primary" />
                            Vitrine
                          </Link>
                          <Link
                            href={`/painel/eventos/${ev.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                          >
                            Gerenciar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
