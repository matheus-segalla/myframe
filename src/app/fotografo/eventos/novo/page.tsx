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
import {
  BRAZIL_STATES,
  EVENT_MODALITIES,
  getCitiesForState,
} from "@/lib/event-constants";

export default function NewEventPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [modality, setModality] = useState("");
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
          modality,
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
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <Link
            href="/fotografo"
            className="inline-flex min-h-10 items-center text-xs text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
          >
            ← Voltar para Área do Fotógrafo
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold tracking-[-0.02em]">
              Criar Novo Evento
            </CardTitle>
            <CardDescription>
              O evento nasce em rascunho para você organizar os subálbuns e subir
              as fotos antes de publicar.
            </CardDescription>
          </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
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
              <div className="space-y-2">
                <Label htmlFor="modality">Modalidade</Label>
                <select
                  id="modality"
                  required
                  value={modality}
                  onChange={(e) => setModality(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 sm:h-10"
                >
                  <option value="">Selecione a modalidade...</option>
                  {EVENT_MODALITIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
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
                <Label htmlFor="locationState">UF</Label>
                <select
                  id="locationState"
                  required
                  value={locationState}
                  onChange={(e) => {
                    setLocationState(e.target.value);
                    setLocationCity("");
                  }}
                  className="flex h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 sm:h-10"
                >
                  <option value="">Selecione a UF...</option>
                  {BRAZIL_STATES.map((st) => (
                    <option key={st.uf} value={st.uf}>
                      {st.uf} — {st.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="locationCity">Cidade</Label>
                <select
                  id="locationCity"
                  required
                  disabled={!locationState}
                  value={locationCity}
                  onChange={(e) => setLocationCity(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10"
                >
                  <option value="">
                    {locationState
                      ? "Selecione a cidade..."
                      : "Selecione a UF primeiro"}
                  </option>
                  {getCitiesForState(locationState).map((cityName) => (
                    <option key={cityName} value={cityName}>
                      {cityName}
                    </option>
                  ))}
                </select>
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
                  className="tabular-nums"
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
                className="w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground transition-colors duration-150 ease-out placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
                placeholder="Informações úteis para os participantes encontrarem suas fotos..."
              />
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-background p-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span>
                  Galeria privada protegida por senha (
                  <code className="font-mono text-xs">noindex</code>)
                </span>
              </label>

              {isPrivate && (
                <div className="space-y-2 pl-6">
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
                    className="font-mono"
                  />
                </div>
              )}

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={hasMinorsDeclared}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setHasMinorsDeclared(checked);
                    if (checked) setIsPrivate(true);
                  }}
                  className="mt-0.5 h-4 w-4 accent-primary"
                />
                <span>
                  Este evento possui participação de menores de idade (ativa
                  obrigatoriamente galeria privada +{" "}
                  <code className="font-mono">noindex</code>)
                </span>
              </label>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-warning-border bg-warning-subtle p-3.5 text-xs text-warning">
              <input
                type="checkbox"
                checked={confirmedMinorsDeclaration}
                onChange={(e) => setConfirmedMinorsDeclaration(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
                required
              />
              <span className="text-foreground/90">
                Declaro que este evento não consiste em evento escolar/infantil
                aberto ao público sem autorização formal e que possuo autoria e
                autorização para captação e comercialização das fotografias.
              </span>
            </label>

            {error && (
              <p className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-xs text-error">
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full font-semibold"
              disabled={loading}
            >
              {loading ? "Criando evento..." : "Criar evento e ir para upload"}
            </Button>
          </form>
        </CardContent>
      </Card>
      </main>
    </div>
  );
}
