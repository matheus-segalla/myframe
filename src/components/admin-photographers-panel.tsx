"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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

  const { data, isLoading, error } = useQuery<{ photographers: PhotographerRow[] }>({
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
    return <p className="text-sm text-muted-foreground">Carregando fotógrafos...</p>;
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        Erro ao carregar lista de fotógrafos.
      </p>
    );
  }

  const list = data?.photographers ?? [];

  if (list.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum fotógrafo cadastrado ainda.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {list.map((p) => {
        const badge = statusLabels[p.status];
        return (
          <div
            key={p.id}
            className="flex flex-col gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{p.displayName}</span>
                <Badge variant={badge.variant}>{badge.label}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {p.user.name} · {p.user.email} · {p.city || "-"}/{p.state || "-"} ·
                Comissão: {(p.commissionRateBps / 100).toFixed(2)}%
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {p.status !== "active" && (
                <Button
                  size="sm"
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
