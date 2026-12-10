"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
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

export default function MeusPedidosPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch("/api/orders/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Falha ao processar solicitação.");
      }
      setFeedback(
        data.message ||
          "Se houver pedidos vinculados a este e-mail, enviamos os links de acesso.",
      );
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-12">
      <Link href="/" className="inline-block text-sm underline">
        ← Voltar para eventos
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Reenviar meus pedidos</CardTitle>
          <CardDescription>
            Informe o e-mail usado na compra para receber novamente os links de
            download das suas fotos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="resend-email">E-mail da compra</Label>
              <Input
                id="resend-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
              />
            </div>

            {error && (
              <p className="rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                {error}
              </p>
            )}

            {feedback && (
              <div className="flex items-start gap-2 rounded border border-success/30 bg-success/15 p-3 text-xs text-success">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Enviando..." : "Enviar links por e-mail"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
