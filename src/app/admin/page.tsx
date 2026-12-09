import Link from "next/link";
import { AdminPhotographersPanel } from "@/components/admin-photographers-panel";
import { SignOutButton } from "@/components/sign-out-button";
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
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Painel Administrativo</h1>
          <p className="text-sm text-muted-foreground">
            Sessão admin: {session.user.email}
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
          <CardTitle>Fotógrafos Cadastrados</CardTitle>
          <CardDescription>
            Aprove ou suspenda contas de fotógrafos (todas as ações são
            registradas em <code>audit_logs</code>).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AdminPhotographersPanel />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Parâmetros Configuráveis (`platform_settings`)</CardTitle>
          <CardDescription>
            Valores técnicos flexíveis sujeitos à validação jurídica/comercial
            pré-Produção.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-md bg-secondary p-4 text-xs">
            {JSON.stringify(settings, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </main>
  );
}
