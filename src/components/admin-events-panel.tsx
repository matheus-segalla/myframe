"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  EyeOff,
  FolderKanban,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminEventRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  isPrivate: boolean;
  eventDate: string;
  locationCity: string;
  locationState: string;
  photographerName: string;
  photosCount: number;
}

const eventStatusLabels: Record<
  string,
  { label: string; variant: "secondary" | "success" | "warning" | "destructive" }
> = {
  published: { label: "Publicado", variant: "success" },
  archived: { label: "Arquivado", variant: "warning" },
  draft: { label: "Rascunho", variant: "secondary" },
  removed: { label: "Removido", variant: "destructive" },
};

export function AdminEventsPanel() {
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useQuery<{
    events: AdminEventRow[];
  }>({
    queryKey: ["admin-events"],
    queryFn: async () => {
      const res = await fetch("/api/admin/events");
      if (!res.ok) throw new Error("Erro ao carregar eventos.");
      return res.json();
    },
  });

  async function updateStatus(
    id: string,
    status: "published" | "archived" | "draft",
  ) {
    setBusyId(id);
    try {
      await fetch(`/api/admin/events/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      await refetch();
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-2.5">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error instanceof Error ? error.message : "Erro ao carregar eventos."}
        </span>
        <Button
          size="sm"
          variant="outline"
          className="min-h-10 border-error-border bg-card text-error hover:bg-error-subtle sm:min-h-9"
          onClick={() => void refetch()}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  const events = data?.events ?? [];

  if (events.length === 0) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" />}
        title="Nenhum evento encontrado"
        description="Quando fotógrafos criarem galerias na plataforma, elas aparecerão aqui para moderação."
      />
    );
  }

  return (
    <div className="space-y-3">
      {/* Cards empilhados para mobile (375px–430px) */}
      <div className="space-y-3 md:hidden">
        {events.map((ev) => {
          const st = eventStatusLabels[ev.status] ?? {
            label: ev.status,
            variant: "secondary" as const,
          };
          return (
            <div
              key={ev.id}
              className="space-y-3 rounded-xl border border-border bg-background p-4 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{ev.title}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    {ev.locationCity}/{ev.locationState}
                    {ev.isPrivate ? " · Privado" : ""}
                  </p>
                </div>
                <Badge variant={st.variant}>{st.label}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                <span>Fotógrafo: {ev.photographerName}</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {new Date(ev.eventDate).toLocaleDateString("pt-BR", {
                    timeZone: "UTC",
                  })}
                </span>
                <span className="font-mono tabular-nums">
                  {ev.photosCount} {ev.photosCount === 1 ? "foto" : "fotos"}
                </span>
              </div>
              <div className="pt-1">
                {ev.status === "published" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11 w-full"
                    disabled={busyId === ev.id}
                    onClick={() => void updateStatus(ev.id, "archived")}
                  >
                    <EyeOff className="h-4 w-4" />
                    Ocultar
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="min-h-11 w-full"
                    disabled={busyId === ev.id}
                    onClick={() => void updateStatus(ev.id, "published")}
                  >
                    <Eye className="h-4 w-4" />
                    Publicar
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabela responsiva para tablet/desktop */}
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-secondary text-muted-foreground">
              <th className="px-4 py-3 font-medium">Evento</th>
              <th className="px-4 py-3 font-medium">Fotógrafo</th>
              <th className="px-4 py-3 font-medium">Fotos</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {events.map((ev) => {
              const st = eventStatusLabels[ev.status] ?? {
                label: ev.status,
                variant: "secondary" as const,
              };
              return (
                <tr
                  key={ev.id}
                  className="transition-colors duration-150 hover:bg-secondary/50"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{ev.title}</p>
                    <p className="text-muted-foreground tabular-nums">
                      {ev.locationCity}/{ev.locationState} ·{" "}
                      {new Date(ev.eventDate).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                      {ev.isPrivate ? " · Privado" : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {ev.photographerName}
                  </td>
                  <td className="px-4 py-3 font-mono text-foreground tabular-nums">
                    {ev.photosCount}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {ev.status === "published" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === ev.id}
                        onClick={() => void updateStatus(ev.id, "archived")}
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Ocultar
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={busyId === ev.id}
                        onClick={() => void updateStatus(ev.id, "published")}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Publicar
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
