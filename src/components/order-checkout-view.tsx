"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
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

interface OrderStatusResponse {
  orderId: string;
  orderCode: string;
  status: string;
  totalCents: number;
  expiresAt: string;
  paidAt: string | null;
  eventTitle: string;
  eventSlug: string;
  photographerName: string;
  provider: string;
  pixQrCode: string | null;
  items: Array<{
    orderItemId: string;
    photoId: string;
    unitPriceCents: number;
    thumbUrl: string | null;
    filename: string;
    grantReady: boolean;
    grantRevoked: boolean;
    downloadCount: number;
    maxDownloads: number;
    grantExpiresAt: string | null;
  }>;
}

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function OrderCheckoutView({
  orderId,
  token,
  initialQrBase64,
}: {
  orderId: string;
  token: string;
  initialQrBase64?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [mockBusy, setMockBusy] = useState(false);

  const { data, isLoading, error, refetch } = useQuery<OrderStatusResponse>({
    queryKey: ["order-status", orderId, token],
    queryFn: async () => {
      const res = await fetch(
        `/api/orders/${orderId}/status?token=${encodeURIComponent(token)}`,
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Não foi possível carregar o pedido.");
      }
      return res.json();
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status || status === "pending") return 2500;
      return false;
    },
  });

  async function handleCopyPix(code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function triggerMockAction(
    action: "approve" | "late_approve" | "disputed_med" | "refund",
  ) {
    setMockBusy(true);
    try {
      await fetch(`/api/orders/${orderId}/mock-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      await refetch();
    } finally {
      setMockBusy(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Carregando detalhes do seu pedido...
          </CardContent>
        </Card>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle>Pedido indisponível</CardTitle>
            <CardDescription>
              {error instanceof Error
                ? error.message
                : "Link inválido ou expirado."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/" className="text-sm underline">
              Voltar para eventos
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  const isPaid = data.status === "paid" || data.status === "late_approved";
  const isRevoked =
    data.status === "disputed_med" ||
    data.status === "refunded" ||
    data.status === "disputed";

  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/eventos/${data.eventSlug}`} className="underline">
          ← Voltar para a galeria
        </Link>
        <Badge
          variant={
            isPaid ? "success" : isRevoked ? "destructive" : "warning"
          }
        >
          {data.status}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pedido {data.orderCode}</CardTitle>
          <CardDescription>
            {data.eventTitle} · Por {data.photographerName} · Total:{" "}
            <strong>{formatBrl(data.totalCents)}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {data.status === "pending" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-md bg-amber-50 p-3 text-xs text-amber-900">
                <Clock className="h-4 w-4 shrink-0" />
                <span>
                  Aguardando pagamento via Pix. Esta página atualiza
                  automaticamente assim que o pagamento for confirmado.
                </span>
              </div>

              {data.pixQrCode && (
                <div className="space-y-3">
                  <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    onClick={() => void handleCopyPix(data.pixQrCode!)}
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4" />
                        Código Pix copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar código Pix (Copia e Cola)
                      </>
                    )}
                  </Button>

                  <div className="rounded-md bg-secondary p-3 font-mono text-[11px] break-all text-muted-foreground">
                    {data.pixQrCode}
                  </div>
                </div>
              )}

              {initialQrBase64 && (
                <div className="flex flex-col items-center gap-2 rounded-md border border-border p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={initialQrBase64}
                    alt="QR Code Pix"
                    className="h-44 w-44"
                  />
                  <span className="text-xs text-muted-foreground">
                    Ou escaneie com outro aparelho
                  </span>
                </div>
              )}

              {data.provider === "mock" && (
                <div className="space-y-2 rounded-md border border-dashed border-border p-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Simulador Local (`PAYMENT_PROVIDER=&quot;mock&quot;`):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={mockBusy}
                      onClick={() => void triggerMockAction("approve")}
                    >
                      Simular Pix Pago
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={mockBusy}
                      onClick={() => void triggerMockAction("late_approve")}
                    >
                      Simular Aprovação Tardia
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {isPaid && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-md bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {data.status === "late_approved"
                      ? "Pagamento aprovado tardiamente!"
                      : "Pagamento confirmado!"}
                  </p>
                  <p className="mt-1 text-xs">
                    Seus <strong>{data.items.length}</strong>{" "}
                    <code>DownloadGrants</code> foram emitidos no banco. Os botões
                    de download do arquivo original (Presigned GET URL) entram na{" "}
                    <strong>Etapa 1.5</strong>.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-border rounded-md border border-border">
                {data.items.map((item) => (
                  <div
                    key={item.orderItemId}
                    className="flex items-center justify-between gap-3 p-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.thumbUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.thumbUrl}
                          alt={item.filename}
                          className="h-12 w-16 rounded object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium">{item.filename}</p>
                        <p className="text-muted-foreground">
                          {formatBrl(item.unitPriceCents)} ·{" "}
                          {item.grantReady
                            ? `Grant ativo (${item.downloadCount}/${item.maxDownloads})`
                            : "Grant revogado"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {data.provider === "mock" && (
                <div className="space-y-2 rounded-md border border-dashed border-border p-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Simular Pós-Venda / Disputa (Local):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={mockBusy}
                      onClick={() => void triggerMockAction("disputed_med")}
                    >
                      Simular Disputa MED
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={mockBusy}
                      onClick={() => void triggerMockAction("refund")}
                    >
                      Simular Reembolso
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {isRevoked && (
            <div className="flex items-start gap-2.5 rounded-md bg-red-50 p-4 text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  Pedido {data.status === "disputed_med" ? "em disputa MED" : "estornado/contestado"}
                </p>
                <p className="mt-1 text-xs">
                  Os links de download associados a este pedido foram
                  automaticamente revogados.
                </p>
              </div>
            </div>
          )}

          {data.status === "expired" && (
            <div className="space-y-3 rounded-md bg-secondary p-4 text-sm">
              <p>O QR Code Pix deste pedido expirou após 30 minutos.</p>
              <Link
                href={`/eventos/${data.eventSlug}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium underline"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Voltar à galeria para gerar novo pedido
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
