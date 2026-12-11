"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, useSession } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isPending || !session?.user) return;
    const role = (session.user as { role?: string }).role;
    if (role === "admin") {
      router.replace("/admin");
    } else if (role === "photographer") {
      router.replace("/painel");
    } else {
      router.replace("/");
    }
  }, [isPending, session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await signIn.email({
        email,
        password,
      });

      if (result.error) {
        setError(result.error.message || "E-mail ou senha inválidos.");
        setLoading(false);
        return;
      }

      const role = (result.data?.user as { role?: string } | undefined)?.role;
      if (role === "admin") {
        router.push("/admin");
      } else if (role === "photographer") {
        router.push("/painel");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Não foi possível realizar o login.");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="flex items-center justify-between">
        <Link href="/" className="transition-opacity hover:opacity-85">
          <BrandLogo variant="horizontal" />
        </Link>
        <ThemeToggle />
      </div>

      <Card className="w-full">
        <CardHeader>
          <CardTitle>Entrar no MyFrame</CardTitle>
          <CardDescription>
            Acesso para fotógrafos, administradores e contas cadastradas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                <Link
                  href="/esqueci-senha"
                  className="text-xs text-muted-foreground underline hover:text-foreground"
                >
                  Esqueci minha senha
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? "Entrando..." : "Entrar"}
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
            <Link
              href="/cadastro-fotografo"
              className="underline hover:text-foreground"
            >
              Cadastrar como fotógrafo
            </Link>
            <Link href="/" className="underline hover:text-foreground">
              Início
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
