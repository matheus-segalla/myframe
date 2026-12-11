"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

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
  const [actionFeedback, setActionFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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
    setActionFeedback(null);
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
      setActionFeedback({
        type: "success",
        text:
          action === "remove"
            ? `Foto removida (${payload.cdnPurged ? "CDN purgada" : payload.purgeNote || "local"}).`
            : "Solicitação indeferida.",
      });
      await refetch();
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao resolver.",
      });
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error instanceof Error ? error.message : "Erro ao carregar fila."}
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

  const requests = data?.requests ?? [];

  if (requests.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-5 w-5" />}
        title="Nenhuma solicitação de remoção registrada"
        description="Pedidos de takedown LGPD aparecerão aqui com prioridade visual para casos envolvendo menores."
      />
    );
  }

  return (
    <div className="space-y-3">
      {actionFeedback && (
        <div
          className={`flex items-center gap-2 rounded-lg border p-3.5 text-xs font-medium ${
            actionFeedback.type === "success"
              ? "border-success-border bg-success-subtle text-success"
              : "border-error-border bg-error-subtle text-error"
          }`}
        >
          {actionFeedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{actionFeedback.text}</span>
        </div>
      )}

      {requests.map((req) => (
        <div
          key={req.id}
          className={`flex flex-col gap-4 rounded-xl border p-4 lg:flex-row lg:items-start lg:justify-between ${
            req.isMinorRelated && req.status === "open"
              ? "border-error-border bg-error-subtle"
              : "border-border bg-background"
          }`}
        >
          <div className="flex min-w-0 items-start gap-3">
            {req.thumbUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={req.thumbUrl}
                alt={req.originalFilename}
                className="h-16 w-20 shrink-0 rounded-md border border-border object-cover"
              />
            )}
            <div className="min-w-0 space-y-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {req.eventTitle}
                </span>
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
              <p className="break-words text-muted-foreground">
                Solicitante:{" "}
                <strong className="text-foreground">{req.requesterName}</strong>{" "}
                ({req.requesterEmail})
                {req.requesterPhone ? ` · ${req.requesterPhone}` : ""}
              </p>
              <p className="break-words text-muted-foreground">
                Motivo: <code className="font-mono">{req.reason}</code> · Foto:{" "}
                <code className="font-mono">{req.originalFilename}</code>
              </p>
              {req.details && (
                <p className="italic text-foreground/90">{req.details}</p>
              )}
              {req.resolutionNotes && (
                <p className="text-muted-foreground">
                  Resolução: {req.resolutionNotes}
                </p>
              )}
            </div>
          </div>

          {req.status === "open" && (
            <div className="flex flex-wrap gap-2 lg:shrink-0">
              <Button
                size="sm"
                variant="destructive"
                className="min-h-11 flex-1 sm:min-h-9 sm:flex-initial"
                disabled={busyId === req.id}
                onClick={() => void handleResolve(req.id, "remove")}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover foto & Purge CDN
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="min-h-11 flex-1 sm:min-h-9 sm:flex-initial"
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
