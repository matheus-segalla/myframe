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
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-warning/30 bg-warning/15 text-warning">
            <Lock className="h-5 w-5" />
          </div>
          <CardTitle>{eventTitle}</CardTitle>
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
              />
            </div>

            {error && (
              <p className="rounded border border-error/30 bg-error/15 p-3 text-sm text-error">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Verificando..." : "Acessar galeria"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
