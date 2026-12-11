import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AdminEventsPanel } from "@/components/admin-events-panel";
import { AdminOrdersPanel } from "@/components/admin-orders-panel";
import { AdminPhotographersPanel } from "@/components/admin-photographers-panel";
import { AdminTakedownsPanel } from "@/components/admin-takedowns-panel";
import { BrandLogo } from "@/components/brand-logo";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAdmin } from "@/modules/auth";
import { getPlatformSettings } from "@/modules/settings";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireAdmin();
  const settings = await getPlatformSettings();

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/admin" className="shrink-0">
              <BrandLogo variant="compact" />
            </Link>
            <span className="h-5 w-px bg-border" aria-hidden="true" />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold tracking-tight">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Admin
              </span>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {session.user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-sm">
            <Link
              href="/admin/visao-global"
              className="inline-flex h-11 items-center rounded-lg border border-primary/30 bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors duration-150 ease-out hover:bg-primary/15 sm:h-9"
            >
              Visão Global
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center px-1.5 text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground sm:min-h-9"
            >
              Vitrine Pública
            </Link>
            <Link
              href="/painel"
              className="inline-flex min-h-11 items-center px-1.5 text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground sm:min-h-9"
            >
              Painel Fotógrafo
            </Link>
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
            Painel Administrativo
          </h1>
          <p className="text-sm text-muted-foreground">
            Moderação LGPD, aprovação de fotógrafos, visibilidade de eventos e
            auditoria de repasses.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Fila de Takedown LGPD</CardTitle>
            <CardDescription>
              Solicitações de remoção de imagem (prioridade visual para casos
              envolvendo menores). O botão de remoção marca a foto como{" "}
              <code className="font-mono">removed</code>, grava{" "}
              <code className="font-mono">audit_logs</code> e aciona a
              Cloudflare Cache Purge API.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AdminTakedownsPanel />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Fotógrafos Cadastrados</CardTitle>
            <CardDescription>
              Aprove ou suspenda contas de fotógrafos (todas as ações são
              registradas em <code className="font-mono">audit_logs</code>).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AdminPhotographersPanel />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Eventos (Publicar / Ocultar)
            </CardTitle>
            <CardDescription>
              Controle de visibilidade das galerias publicadas na vitrine.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AdminEventsPanel />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Pedidos e Repasses (Split 1:1)
            </CardTitle>
            <CardDescription>
              Últimos 50 pedidos com comissão da plataforma e repasse líquido ao
              fotógrafo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AdminOrdersPanel />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Parâmetros Configuráveis (<code className="font-mono">platform_settings</code>)
            </CardTitle>
            <CardDescription>
              Valores técnicos flexíveis sujeitos à validação jurídica/comercial
              pré-Produção.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-xl border border-border bg-secondary p-4 font-mono text-xs text-foreground">
              {JSON.stringify(settings, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
