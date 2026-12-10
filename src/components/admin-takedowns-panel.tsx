"use client";

import { useQuery } from "@tanstack/react-query";
import { Trash2, XCircle } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface TakedownItem {
  id: string;
  photoId: string;
  eventTitle: string;
  eventSlug: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string | null;
  reason: string;
  details: string | null;
  isMinorRelated: boolean;
  status: string;
  cdnPurgedAt: string | null;
  resolvedAt: string | null;
  resolutionNotes: string | null;
  createdAt: string;
  thumbUrl: string | null;
  photoStatus: string;
  originalFilename: string;
}

export function AdminTakedownsPanel() {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useQuery<{
    requests: TakedownItem[];
  }>({
    queryKey: ["admin-takedowns"],
    queryFn: async () => {
      const res = await fetch("/api/admin/takedowns");
      if (!res.ok) throw new Error("Erro ao carregar fila de takedowns.");
      return res.json();
    },
  });

  async function handleResolve(id: string, action: "remove" | "reject") {
    setBusyId(id);
    setActionMsg(null);
    try {
      const res = await fetch(`/api/admin/takedowns/${id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || "Falha ao processar takedown.");
      }
      setActionMsg(
        action === "remove"
          ? `Foto removida (${payload.cdnPurged ? "CDN purgada" : payload.purgeNote || "local"}).`
          : "Solicitação indeferida.",
      );
      await refetch();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Erro ao resolver.");
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">
        Carregando fila de remoção LGPD...
      </p>
    );
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "Erro ao carregar fila."}
      </p>
    );
  }

  const requests = data?.requests ?? [];

  if (requests.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma solicitação de remoção registrada.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {actionMsg && (
        <div className="rounded-md bg-secondary p-3 text-xs font-medium">
          {actionMsg}
        </div>
      )}

      {requests.map((req) => (
        <div
          key={req.id}
          className={`flex flex-wrap items-start justify-between gap-4 rounded-md border p-4 ${
            req.isMinorRelated && req.status === "open"
              ? "border-destructive/60 bg-destructive/5"
              : "border-border bg-card"
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            {req.thumbUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={req.thumbUrl}
                alt={req.originalFilename}
                className="h-16 w-20 rounded object-cover"
              />
            )}
            <div className="space-y-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sm">{req.eventTitle}</span>
                {req.isMinorRelated && (
                  <Badge variant="destructive">Menor de idade</Badge>
                )}
                <Badge
                  variant={
                    req.status === "open"
                      ? "warning"
                      : req.status === "removed"
                        ? "destructive"
                        : "secondary"
                  }
                >
                  {req.status}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                Solicitante: <strong>{req.requesterName}</strong> ({req.requesterEmail})
                {req.requesterPhone ? ` · ${req.requesterPhone}` : ""}
              </p>
              <p className="text-muted-foreground">
                Motivo: <code>{req.reason}</code> · Foto:{" "}
                <code>{req.originalFilename}</code>
              </p>
              {req.details && <p className="italic">{req.details}</p>}
              {req.resolutionNotes && (
                <p className="text-muted-foreground">
                  Resolução: {req.resolutionNotes}
                </p>
              )}
            </div>
          </div>

          {req.status === "open" && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="destructive"
                disabled={busyId === req.id}
                onClick={() => void handleResolve(req.id, "remove")}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover foto & Purge CDN
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === req.id}
                onClick={() => void handleResolve(req.id, "reject")}
              >
                <XCircle className="h-3.5 w-3.5" />
                Indeferir
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
