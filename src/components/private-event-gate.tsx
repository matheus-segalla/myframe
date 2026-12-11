"use client";

import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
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

export function PrivateEventGate({
  slug,
  eventTitle,
}: {
  slug: string;
  eventTitle: string;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/events/${slug}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Senha inválida.");
        setLoading(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Erro de conexão ao verificar a senha.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <main className="w-full max-w-md">
        <Card className="w-full">
          <CardHeader>
            <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-warning-border bg-warning-subtle text-warning">
              <Lock className="h-5 w-5" />
            </div>
            <CardTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
              {eventTitle}
            </CardTitle>
            <CardDescription>
              Esta galeria é privada. Digite a senha ou código fornecido pelo
              organizador ou fotógrafo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code">Código de acesso</Label>
                <Input
                  id="code"
                  type="password"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Digite o código"
                  className="h-11"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
                  {error}
                </p>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? "Verificando..." : "Acessar galeria"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
