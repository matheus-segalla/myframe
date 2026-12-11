"use client";

import { ArrowLeft, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PublicHeader } from "@/components/public-header";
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
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader activeRoute="orders" />

      <main className="mx-auto max-w-md space-y-5 px-4 py-6 sm:space-y-6 sm:py-12">
        <Link
          href="/eventos"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-sm text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Voltar para eventos</span>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>Reenviar meus pedidos</CardTitle>
            <CardDescription>
              Informe o e-mail usado na compra para receber novamente os links
              de download das suas fotos.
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
                  className="h-11"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-xs text-error"
                >
                  {error}
                </p>
              )}

              {feedback && (
                <div className="flex items-start gap-2.5 rounded-lg border border-success-border bg-success-subtle p-3.5 text-xs leading-relaxed text-success">
                  <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{feedback}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="h-11 w-full font-semibold"
                disabled={submitting}
              >
                {submitting ? "Enviando..." : "Enviar links por e-mail"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
