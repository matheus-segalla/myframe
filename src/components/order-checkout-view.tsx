"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Mail,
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
  const [downloadingItemId, setDownloadingItemId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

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

  async function handleDownloadOriginal(orderItemId: string) {
    setDownloadError(null);
    setDownloadingItemId(orderItemId);
    try {
      const res = await fetch("/api/downloads/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, orderItemId, token }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.downloadUrl) {
        throw new Error(
          payload.error || "Não foi possível gerar o link de download.",
        );
      }

      const link = document.createElement("a");
      link.href = payload.downloadUrl;
      link.download = payload.filename || "foto-myframe.jpg";
      document.body.appendChild(link);
      link.click();
      link.remove();

      await refetch();
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : "Falha ao baixar arquivo.",
      );
    } finally {
      setDownloadingItemId(null);
    }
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
              <div className="flex items-start gap-2.5 rounded border border-warning/30 bg-warning/15 p-3.5 text-xs text-warning">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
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
                    className="w-full font-semibold"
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

                  <div className="rounded border border-border bg-background p-3 font-mono text-[11px] break-all text-muted-foreground">
                    {data.pixQrCode}
                  </div>
                </div>
              )}

              {initialQrBase64 && (
                <div className="flex flex-col items-center gap-2.5 rounded border border-border bg-background p-4">
                  <div className="rounded bg-white p-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={initialQrBase64}
                      alt="QR Code Pix"
                      className="h-44 w-44"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Ou escaneie com o app do seu banco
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
              <div className="flex items-start gap-2.5 rounded border border-success/30 bg-success/15 p-4 text-sm text-success">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {data.status === "late_approved"
                      ? "Pagamento aprovado tardiamente!"
                      : "Pagamento confirmado!"}
                  </p>
                  <p className="mt-1 text-xs text-foreground/85">
                    Suas <strong>{data.items.length}</strong>{" "}
                    {data.items.length === 1 ? "foto está liberada" : "fotos estão liberadas"}{" "}
                    para download individual em alta resolução.
                  </p>
                </div>
              </div>

              {downloadError && (
                <div className="rounded border border-error/30 bg-error/15 p-3 text-xs text-error">
                  {downloadError}
                </div>
              )}

              <div className="divide-y divide-border rounded border border-border bg-background">
                {data.items.map((item) => {
                  const exhausted = item.downloadCount >= item.maxDownloads;
                  const canDownload = item.grantReady && !item.grantRevoked && !exhausted;
                  const isBusy = downloadingItemId === item.orderItemId;

                  return (
                    <div
                      key={item.orderItemId}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.thumbUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbUrl}
                            alt={item.filename}
                            className="h-12 w-16 rounded-xs object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{item.filename}</p>
                          <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {formatBrl(item.unitPriceCents)} ·{" "}
                            {item.grantRevoked
                              ? "Grant revogado"
                              : exhausted
                                ? `Limite atingido (${item.downloadCount}/${item.maxDownloads})`
                                : `Downloads: ${item.downloadCount}/${item.maxDownloads}`}
                          </p>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant={canDownload ? "default" : "outline"}
                        disabled={!canDownload || isBusy}
                        onClick={() => void handleDownloadOriginal(item.orderItemId)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        {isBusy
                          ? "Gerando..."
                          : canDownload
                            ? "Baixar foto"
                            : "Indisponível"}
                      </Button>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded border border-border bg-secondary/60 px-3.5 py-2.5 text-xs">
                <span className="text-muted-foreground">
                  Precisa acessar de outro aparelho?
                </span>
                <Link
                  href="/meus-pedidos"
                  className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Reenviar link por e-mail
                </Link>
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
            <div className="flex items-start gap-2.5 rounded border border-error/30 bg-error/15 p-4 text-sm text-error">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  Pedido {data.status === "disputed_med" ? "em disputa MED" : "estornado/contestado"}
                </p>
                <p className="mt-1 text-xs text-foreground/85">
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
