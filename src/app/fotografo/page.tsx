import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSessionPhotographer } from "@/modules/auth";

export const dynamic = "force-dynamic";

const statusMap = {
  pending_approval: { label: "Aguardando aprovação", variant: "warning" as const },
  active: { label: "Ativo", variant: "success" as const },
  suspended: { label: "Suspenso", variant: "destructive" as const },
};

export default async function PhotographerDashboardPage() {
  const { session, profile } = await getSessionPhotographer();
  const badge =
    statusMap[profile.status as keyof typeof statusMap] ?? statusMap.pending_approval;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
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
              subir galerias na Etapa 1.2.
            </p>
          )}
          {profile.status === "active" && (
            <p className="rounded-md bg-emerald-50 p-3 text-emerald-800">
              Conta aprovada! Os fluxos de criação de eventos e upload em massa
              serão habilitados na Etapa 1.2.
            </p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
