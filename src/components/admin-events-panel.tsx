"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
      <p className="text-sm text-muted-foreground">Carregando eventos...</p>
    );
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "Erro ao carregar eventos."}
      </p>
    );
  }

  const events = data?.events ?? [];

  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum evento encontrado.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card">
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
          {events.map((ev) => (
            <tr key={ev.id} className="hover:bg-secondary/50">
              <td className="px-4 py-3">
                <p className="font-medium text-foreground">{ev.title}</p>
                <p className="text-muted-foreground">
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
              <td className="px-4 py-3 font-mono tabular-nums">
                {ev.photosCount}
              </td>
              <td className="px-4 py-3">
                <Badge
                  variant={
                    ev.status === "published"
                      ? "success"
                      : ev.status === "archived"
                        ? "warning"
                        : "secondary"
                  }
                >
                  {ev.status}
                </Badge>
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
          ))}
        </tbody>
      </table>
    </div>
  );
}
