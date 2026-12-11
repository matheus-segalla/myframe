"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Receipt, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminOrderItem {
  id: string;
  orderCode: string;
  status: string;
  buyerName: string;
  buyerEmail: string;
  totalCents: number;
  platformFeeCents: number;
  photographerNetCents: number;
  itemsCount: number;
  eventTitle: string;
  photographerName: string;
  paidAt: string | null;
  createdAt: string;
}

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function AdminOrdersPanel() {
  const { data, isLoading, error, refetch } = useQuery<{
    orders: AdminOrderItem[];
  }>({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const res = await fetch("/api/admin/orders");
      if (!res.ok) throw new Error("Erro ao carregar pedidos.");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-2.5">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error instanceof Error ? error.message : "Erro ao carregar pedidos."}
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

  const orders = data?.orders ?? [];

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<Receipt className="h-5 w-5" />}
        title="Nenhum pedido registrado até o momento"
        description="As transações Pix e os repasses de comissão aparecerão listados aqui."
      />
    );
  }

  return (
    <div className="divide-y divide-border rounded-xl border border-border bg-card">
      {orders.map((o) => (
        <div
          key={o.id}
          className="flex flex-col gap-3 p-4 text-xs transition-colors duration-150 hover:bg-secondary/40 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-foreground">
                {o.orderCode}
              </span>
              <Badge
                variant={
                  o.status === "paid" || o.status === "late_approved"
                    ? "success"
                    : o.status === "pending"
                      ? "warning"
                      : "destructive"
                }
              >
                {o.status}
              </Badge>
            </div>
            <p className="break-words text-muted-foreground">
              {o.eventTitle} · Fotógrafo:{" "}
              <strong className="text-foreground">{o.photographerName}</strong>{" "}
              · Comprador: {o.buyerName} ({o.buyerEmail})
            </p>
          </div>
          <div className="shrink-0 space-y-0.5 sm:text-right">
            <p className="font-mono font-semibold text-foreground tabular-nums">
              Total: {formatBrl(o.totalCents)} ({o.itemsCount}{" "}
              {o.itemsCount === 1 ? "foto" : "fotos"})
            </p>
            <p className="font-mono text-muted-foreground tabular-nums">
              Plataforma: {formatBrl(o.platformFeeCents)} · Repasse:{" "}
              <span className="text-primary">
                {formatBrl(o.photographerNetCents)}
              </span>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
