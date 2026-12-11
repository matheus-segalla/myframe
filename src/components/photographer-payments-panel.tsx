"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Link2,
  Receipt,
  RefreshCw,
  Unlink,
} from "lucide-react";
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
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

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

  const { data, isLoading, error, refetch } = useQuery<SalesResponse>({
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
          <div className="flex flex-wrap items-center justify-between gap-2">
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
            <p className="rounded-lg border border-border bg-background p-3.5 text-xs leading-relaxed text-muted-foreground">
              O ambiente local está usando{" "}
              <code className="font-mono text-foreground">
                PAYMENT_PROVIDER=&quot;mock&quot;
              </code>{" "}
              (custo R$ 0). Quando configurar o Sandbox do Mercado Pago em{" "}
              <code className="font-mono text-foreground">
                PAYMENT_PROVIDER=&quot;mercado_pago&quot;
              </code>
              , o botão de conexão OAuth ficará ativo aqui.
            </p>
          ) : mpConnected ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-success-border bg-success-subtle p-3.5 text-xs text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="min-w-0 break-all">
                  Conta Mercado Pago conectada (ID:{" "}
                  <code className="font-mono">{mpUserId}</code>)
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="min-h-11 sm:min-h-9"
                disabled={disconnecting}
                onClick={() => void handleDisconnect()}
              >
                <Unlink className="h-4 w-4" />
                {disconnecting ? "Desconectando..." : "Desconectar conta"}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Conecte sua conta Mercado Pago para receber automaticamente no
                split das suas vendas.
              </p>
              <a
                href="/api/payments/mercadopago/connect"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 sm:h-10"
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
          {isLoading ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-background p-3">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-10" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-5 w-20" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            </div>
          ) : error || !data ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-border bg-error-subtle p-3.5 text-xs text-error">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Não foi possível carregar o extrato de vendas.
              </span>
              <Button
                size="sm"
                variant="outline"
                className="min-h-9 border-error-border bg-card text-error hover:bg-error-subtle"
                onClick={() => void refetch()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Tentar novamente
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-background p-3.5 text-xs sm:grid-cols-3 sm:gap-2">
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
                <EmptyState
                  icon={<Receipt className="h-5 w-5" />}
                  title="Nenhuma venda confirmada ainda"
                  description="Assim que seus clientes concluírem pagamentos via Pix, os repasses aparecerão aqui."
                  className="py-8"
                />
              ) : (
                <div className="max-h-52 space-y-2 overflow-y-auto text-xs">
                  {data.orders.slice(0, 10).map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5 transition-colors duration-150 hover:bg-secondary/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          <span className="font-mono">{o.orderCode}</span> ·{" "}
                          {o.buyerName}
                        </p>
                        <p className="truncate text-muted-foreground tabular-nums">
                          {o.eventTitle} ({o.itemsCount}{" "}
                          {o.itemsCount === 1 ? "foto" : "fotos"})
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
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
