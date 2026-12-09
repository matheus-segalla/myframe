import Link from "next/link";
import { Camera, ShieldCheck, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-4 py-12">
      <div className="mb-8 space-y-3">
        <Badge variant="secondary">Etapa 1.1 — Fundação Local (R$ 0)</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          MyFrame — Marketplace Regional de Fotografia de Eventos
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Ambiente de desenvolvimento local (sem Docker) com Next.js 16, Prisma 7,
          Better Auth, PostgreSQL (Neon Free) e envio de e-mail em modo console.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <Camera className="mb-2 h-6 w-6 text-primary" />
            <CardTitle className="text-lg">Entrar</CardTitle>
            <CardDescription>
              Acesse sua conta de fotógrafo ou administrador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/login"
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Fazer login
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <UserPlus className="mb-2 h-6 w-6 text-primary" />
            <CardTitle className="text-lg">Sou Fotógrafo</CardTitle>
            <CardDescription>
              Cadastre seu perfil para publicar eventos após aprovação.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/cadastro-fotografo"
              className="inline-flex h-10 w-full items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-accent"
            >
              Criar conta
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <ShieldCheck className="mb-2 h-6 w-6 text-primary" />
            <CardTitle className="text-lg">Saúde do Sistema</CardTitle>
            <CardDescription>
              Verifique a conexão com PostgreSQL (Neon) e status do Object Storage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/api/health"
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-secondary px-4 text-sm font-medium text-secondary-foreground hover:bg-secondary/80"
            >
              Abrir /api/health
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <Link href="/fotografo" className="underline hover:text-foreground">
          Área do Fotógrafo
        </Link>
        <Link href="/admin" className="underline hover:text-foreground">
          Painel Admin
        </Link>
        <Link href="/esqueci-senha" className="underline hover:text-foreground">
          Recuperar senha
        </Link>
      </div>
    </main>
  );
}
