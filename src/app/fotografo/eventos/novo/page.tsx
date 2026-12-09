"use client";

import Link from "next/link";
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

export default function NewEventPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [locationCity, setLocationCity] = useState("");
  const [locationState, setLocationState] = useState("");
  const [organizerName, setOrganizerName] = useState("");
  const [priceBrl, setPriceBrl] = useState("20,00");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [hasMinorsDeclared, setHasMinorsDeclared] = useState(false);
  const [confirmedMinorsDeclaration, setConfirmedMinorsDeclaration] =
    useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function parsePriceCents(raw: string): number {
    const normalized = raw.replace(/\./g, "").replace(",", ".").trim();
    const num = Number(normalized);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round(num * 100);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const priceCents = parsePriceCents(priceBrl);
    if (priceCents <= 0) {
      setError("Informe um preço válido maior que zero (ex.: 20,00).");
      return;
    }

    if (hasMinorsDeclared && !isPrivate) {
      setError(
        "Eventos com menores de idade declarados exigem ativar o Modo Privado com senha.",
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/photographer/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || undefined,
          eventDate,
          locationCity,
          locationState: locationState.toUpperCase(),
          organizerName: organizerName || undefined,
          defaultPhotoPriceCents: priceCents,
          isPrivate,
          accessCode: isPrivate ? accessCode : undefined,
          hasMinorsDeclared,
          confirmedMinorsDeclaration,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível criar o evento.");
        setLoading(false);
        return;
      }

      router.push(`/fotografo/eventos/${data.event.id}`);
      router.refresh();
    } catch {
      setError("Erro de conexão ao criar evento.");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/fotografo" className="text-sm underline">
          ← Voltar para Área do Fotógrafo
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Criar Novo Evento</CardTitle>
          <CardDescription>
            O evento nasce em rascunho para você organizar os subálbuns e subir
            as fotos antes de publicar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Título do evento</Label>
              <Input
                id="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Torneio Regional de Beach Tennis — Etapa Verão"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="eventDate">Data do evento</Label>
                <Input
                  id="eventDate"
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="locationCity">Cidade</Label>
                <Input
                  id="locationCity"
                  required
                  value={locationCity}
                  onChange={(e) => setLocationCity(e.target.value)}
                  placeholder="Campinas"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="locationState">UF</Label>
                <Input
                  id="locationState"
                  required
                  maxLength={2}
                  value={locationState}
                  onChange={(e) => setLocationState(e.target.value.toUpperCase())}
                  placeholder="SP"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="priceBrl">Preço por foto (R$)</Label>
                <Input
                  id="priceBrl"
                  required
                  value={priceBrl}
                  onChange={(e) => setPriceBrl(e.target.value)}
                  placeholder="20,00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="organizerName">Organizador (opcional)</Label>
                <Input
                  id="organizerName"
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  placeholder="Arena Centro"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição (opcional)</Label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Informações úteis para os participantes encontrarem suas fotos..."
              />
            </div>

            <div className="space-y-3 rounded-md border border-border bg-secondary/40 p-4">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                />
                <span>Galeria privada protegida por senha (`noindex`)</span>
              </label>

              {isPrivate && (
                <div className="space-y-2">
                  <Label htmlFor="accessCode">
                    Senha / Código de acesso da galeria (mín. 4 caracteres)
                  </Label>
                  <Input
                    id="accessCode"
                    required={isPrivate}
                    minLength={4}
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Ex.: ARENA2026"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={hasMinorsDeclared}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setHasMinorsDeclared(checked);
                    if (checked) setIsPrivate(true);
                  }}
                />
                <span>
                  Este evento possui participação de menores de idade (ativa
                  obrigatoriamente galeria privada + `noindex`)
                </span>
              </label>
            </div>

            <label className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <input
                type="checkbox"
                checked={confirmedMinorsDeclaration}
                onChange={(e) => setConfirmedMinorsDeclaration(e.target.checked)}
                className="mt-0.5"
                required
              />
              <span>
                Declaro que este evento não consiste em evento escolar/infantil
                aberto ao público sem autorização formal e que possuo autoria e
                autorização para captação e comercialização das fotografias.
              </span>
            </label>

            {error && (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Criando evento..." : "Criar evento e ir para upload"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
