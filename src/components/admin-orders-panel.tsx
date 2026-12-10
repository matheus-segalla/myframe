"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";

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
  const { data, isLoading, error } = useQuery<{ orders: AdminOrderItem[] }>({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const res = await fetch("/api/admin/orders");
      if (!res.ok) throw new Error("Erro ao carregar pedidos.");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">Carregando pedidos...</p>
    );
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "Erro ao carregar pedidos."}
      </p>
    );
  }

  const orders = data?.orders ?? [];

  if (orders.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum pedido registrado até o momento.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border rounded-md border border-border">
      {orders.map((o) => (
        <div
          key={o.id}
          className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs"
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-semibold">{o.orderCode}</span>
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
            <p className="text-muted-foreground">
              {o.eventTitle} · Fotógrafo: <strong>{o.photographerName}</strong>{" "}
              · Comprador: {o.buyerName} ({o.buyerEmail})
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold">
              Total: {formatBrl(o.totalCents)} ({o.itemsCount}{" "}
              {o.itemsCount === 1 ? "foto" : "fotos"})
            </p>
            <p className="text-muted-foreground">
              Plataforma: {formatBrl(o.platformFeeCents)} · Repasse:{" "}
              {formatBrl(o.photographerNetCents)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
