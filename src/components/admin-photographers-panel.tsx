"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, RefreshCw, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

interface PhotographerRow {
  id: string;
  displayName: string;
  slug: string;
  city: string | null;
  state: string | null;
  status: "pending_approval" | "active" | "suspended";
  commissionRateBps: number;
  user: {
    id: string;
    email: string;
    name: string;
    createdAt: string;
  };
}

const statusLabels: Record<
  PhotographerRow["status"],
  { label: string; variant: "warning" | "success" | "destructive" }
> = {
  pending_approval: { label: "Aguardando aprovação", variant: "warning" },
  active: { label: "Ativo", variant: "success" },
  suspended: { label: "Suspenso", variant: "destructive" },
};

export function AdminPhotographersPanel() {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery<{
    photographers: PhotographerRow[];
  }>({
    queryKey: ["admin-photographers"],
    queryFn: async () => {
      const res = await fetch("/api/admin/photographers");
      if (!res.ok) throw new Error("Falha ao carregar fotógrafos");
      return res.json();
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: PhotographerRow["status"];
    }) => {
      const res = await fetch(`/api/admin/photographers/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Falha ao atualizar status");
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-photographers"] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Erro ao carregar lista de fotógrafos.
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

  const list = data?.photographers ?? [];

  if (list.length === 0) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" />}
        title="Nenhum fotógrafo cadastrado ainda"
        description="Novas solicitações de cadastro de fotógrafos aparecerão aqui para aprovação."
      />
    );
  }

  return (
    <div className="space-y-3">
      {list.map((p) => {
        const badge = statusLabels[p.status];
        return (
          <div
            key={p.id}
            className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 transition-colors duration-150 hover:bg-secondary/40 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-foreground">
                  {p.displayName}
                </span>
                <Badge variant={badge.variant}>{badge.label}</Badge>
              </div>
              <p className="break-words text-xs text-muted-foreground">
                {p.user.name} ·{" "}
                <span className="font-mono">{p.user.email}</span> ·{" "}
                {p.city || "-"}/{p.state || "-"} · Comissão:{" "}
                <span className="font-mono text-foreground tabular-nums">
                  {(p.commissionRateBps / 100).toFixed(2)}%
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {p.status !== "active" && (
                <Button
                  size="sm"
                  className="min-h-11 flex-1 sm:min-h-9 sm:flex-initial"
                  disabled={updateStatus.isPending}
                  onClick={() =>
                    updateStatus.mutate({ id: p.id, status: "active" })
                  }
                >
                  Aprovar
                </Button>
              )}
              {p.status !== "suspended" && (
                <Button
                  size="sm"
                  variant="destructive"
                  className="min-h-11 flex-1 sm:min-h-9 sm:flex-initial"
                  disabled={updateStatus.isPending}
                  onClick={() =>
                    updateStatus.mutate({ id: p.id, status: "suspended" })
                  }
                >
                  Suspender
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
