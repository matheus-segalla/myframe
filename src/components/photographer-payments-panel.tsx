"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, DollarSign, Link2, Unlink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SalesResponse {
  summary: {
    paidOrdersCount: number;
    grossCents: number;
    platformFeeCents: number;
    netCents: number;
  };
  orders: Array<{
    id: string;
    orderCode: string;
    eventTitle: string;
    buyerName: string;
    itemsCount: number;
    totalCents: number;
    platformFeeCents: number;
    photographerNetCents: number;
    status: string;
    paidAt: string | null;
    createdAt: string;
  }>;
}

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function PhotographerPaymentsPanel({
  paymentProvider,
  mpConnected,
  mpUserId,
}: {
  paymentProvider: "mock" | "mercado_pago";
  mpConnected: boolean;
  mpUserId: string | null;
}) {
  const router = useRouter();
  const [disconnecting, setDisconnecting] = useState(false);

  const { data, isLoading } = useQuery<SalesResponse>({
    queryKey: ["photographer-sales"],
    queryFn: async () => {
      const res = await fetch("/api/photographer/sales");
      if (!res.ok) throw new Error("Falha ao carregar vendas");
      return res.json();
    },
  });

  async function handleDisconnect() {
    setDisconnecting(true);
    try {
      await fetch("/api/payments/mercadopago/disconnect", { method: "POST" });
      router.refresh();
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-lg">Recebimentos & Split</CardTitle>
            <Badge variant={mpConnected ? "success" : "secondary"}>
              {paymentProvider === "mock"
                ? "Modo Mock Local"
                : mpConnected
                  ? "MP Conectado"
                  : "MP Pendente"}
            </Badge>
          </div>
          <CardDescription>
            Split automático 1:1 via Mercado Pago (Pix no MVP v1).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {paymentProvider === "mock" ? (
            <p className="rounded border border-border bg-background p-3 text-xs text-muted-foreground">
              O ambiente local está usando{" "}
              <code className="font-mono text-foreground">PAYMENT_PROVIDER=&quot;mock&quot;</code>{" "}
              (custo R$ 0). Quando configurar o Sandbox do Mercado Pago em{" "}
              <code className="font-mono text-foreground">PAYMENT_PROVIDER=&quot;mercado_pago&quot;</code>
              , o botão de conexão OAuth ficará ativo aqui.
            </p>
          ) : mpConnected ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded border border-success/30 bg-success/15 p-3 text-xs text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Conta Mercado Pago conectada (ID:{" "}
                  <code className="font-mono">{mpUserId}</code>)
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={disconnecting}
                onClick={() => void handleDisconnect()}
              >
                <Unlink className="h-4 w-4" />
                {disconnecting ? "Desconectando..." : "Desconectar conta"}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Conecte sua conta Mercado Pago para receber automaticamente no
                split das suas vendas.
              </p>
              <a
                href="/api/payments/mercadopago/connect"
                className="inline-flex h-9 items-center gap-2 rounded bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Link2 className="h-4 w-4" />
                Conectar Mercado Pago
              </a>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-lg">Extrato de Vendas</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </div>
          <CardDescription>
            Resumo dos pedidos pagos e líquido estimado antes da taxa do gateway.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {isLoading || !data ? (
            <p className="text-xs text-muted-foreground">Carregando extrato...</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 rounded border border-border bg-background p-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Pedidos pagos</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
                    {data.summary.paidOrdersCount}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Bruto</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
                    {formatBrl(data.summary.grossCents)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Líquido (pré-MP)</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-primary tabular-nums">
                    {formatBrl(data.summary.netCents)}
                  </p>
                </div>
              </div>

              {data.orders.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nenhuma venda confirmada ainda.
                </p>
              ) : (
                <div className="max-h-44 space-y-2 overflow-y-auto text-xs">
                  {data.orders.slice(0, 10).map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded border border-border bg-background px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          <span className="font-mono">{o.orderCode}</span> ·{" "}
                          {o.buyerName}
                        </p>
                        <p className="truncate text-muted-foreground">
                          {o.eventTitle} ({o.itemsCount} fotos)
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-semibold text-primary tabular-nums">
                          {formatBrl(o.photographerNetCents)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {o.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
