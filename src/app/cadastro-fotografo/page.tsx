"use client";

import Link from "next/link";
import { useState } from "react";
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
import { BRAZIL_STATES, getCitiesForState } from "@/lib/event-constants";

export default function RegisterPhotographerPage() {
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register-photographer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          displayName,
          city,
          state,
          email,
          password,
          acceptedTerms,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível concluir o cadastro.");
        setLoading(false);
        return;
      }

      setSuccess(true);
    } catch {
      setError("Erro de conexão ao enviar cadastro.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-4 py-10">
      <div className="flex items-center justify-between">
        <Link href="/" className="transition-opacity hover:opacity-85">
          <BrandLogo variant="horizontal" />
        </Link>
        <ThemeToggle />
      </div>

      <Card className="w-full">
        <CardHeader>
          <CardTitle>Cadastro de Fotógrafo</CardTitle>
          <CardDescription>
            Crie sua conta para publicar galerias regionais após aprovação do
            administrador.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {success ? (
            <div className="space-y-4">
              <p className="rounded-lg border border-success-border bg-success-subtle p-4 text-sm text-success">
                Cadastro realizado com sucesso! Sua conta está com status{" "}
                <strong>aguardando aprovação</strong>. Você já pode fazer login
                para acompanhar o status.
              </p>
              <Link
                href="/login"
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-brand-accent"
              >
                Ir para o Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome completo</Label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maria Silva"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="displayName">Nome profissional / Estúdio</Label>
                <Input
                  id="displayName"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Maria Silva Esportes"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="state">UF</Label>
                  <select
                    id="state"
                    required
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      setCity("");
                    }}
                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 sm:h-10"
                  >
                    <option value="">UF...</option>
                    {BRAZIL_STATES.map((st) => (
                      <option key={st.uf} value={st.uf}>
                        {st.uf} — {st.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="city">Cidade</Label>
                  <select
                    id="city"
                    required
                    disabled={!state}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10"
                  >
                    <option value="">
                      {state ? "Selecione a cidade..." : "Selecione a UF primeiro"}
                    </option>
                    {getCitiesForState(state).map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maria@exemplo.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha (mín. 8 caracteres)</Label>
                <Input
                  id="password"
                  type="password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                  required
                />
                <span className="leading-relaxed">
                  Declaro que li e aceito os Termos de Uso do Fotógrafo e a
                  Política de Privacidade da plataforma MyFrame.
                </span>
              </label>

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
                {loading ? "Cadastrando..." : "Criar conta de fotógrafo"}
              </Button>
            </form>
          )}

          <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
            <Link href="/login" className="underline hover:text-foreground">
              Já tenho conta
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
