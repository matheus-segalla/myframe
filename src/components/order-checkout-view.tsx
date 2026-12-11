"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ImageIcon,
  Mail,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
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

interface StatusDisplayMeta {
  label: string;
  variant: NonNullable<BadgeProps["variant"]>;
}

function getOrderStatusMeta(status: string): StatusDisplayMeta {
  switch (status) {
    case "pending":
      return { label: "Aguardando pagamento", variant: "warning" };
    case "paid":
      return { label: "Pago", variant: "success" };
    case "late_approved":
      return { label: "Pago (aprovação tardia)", variant: "success" };
    case "disputed_med":
      return { label: "Em análise (MED)", variant: "destructive" };
    case "disputed":
      return { label: "Em disputa", variant: "destructive" };
    case "refunded":
      return { label: "Estornado", variant: "destructive" };
    case "expired":
      return { label: "Expirado", variant: "secondary" };
    case "cancelled":
    case "canceled":
      return { label: "Cancelado", variant: "destructive" };
    default:
      return { label: "Em processamento", variant: "outline" };
  }
}

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function OrderCheckoutSkeleton() {
  return (
    <main
      className="mx-auto max-w-xl space-y-6 px-4 py-6 sm:py-10"
      aria-busy="true"
      aria-label="Carregando detalhes do pedido"
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-6 w-36 rounded-full" />
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-6 w-24" />
          </div>
          <Skeleton className="h-4 w-3/4" />
        </CardHeader>
        <CardContent className="space-y-5">
          <Skeleton className="h-16 w-full rounded-lg" />

          <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-secondary/40 p-5">
            <Skeleton className="h-48 w-48 rounded-xl" />
            <Skeleton className="h-4 w-52" />
          </div>

          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />

          <div className="space-y-2.5 pt-2">
            <Skeleton className="h-4 w-36" />
            <div className="space-y-2 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-12 w-16 rounded-sm" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3.5 w-20" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-border">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-12 w-16 rounded-sm" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3.5 w-20" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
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
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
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
    return <OrderCheckoutSkeleton />;
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 sm:py-12">
        <EmptyState
          icon={<AlertTriangle className="h-5 w-5 text-error" />}
          title="Pedido indisponível"
          description={
            error instanceof Error
              ? error.message
              : "Este link é inválido ou expirou. Você pode solicitar o reenvio do link pelo seu e-mail de compra."
          }
          action={
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/meus-pedidos"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Mail className="h-4 w-4" />
                Reenviar link do pedido
              </Link>
              <Link
                href="/eventos"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors duration-150 ease-out hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Explorar eventos
              </Link>
            </div>
          }
        />
      </main>
    );
  }

  const isPaid = data.status === "paid" || data.status === "late_approved";
  const isRevoked =
    data.status === "disputed_med" ||
    data.status === "refunded" ||
    data.status === "disputed";
  const isCancelled = data.status === "cancelled" || data.status === "canceled";
  const statusMeta = getOrderStatusMeta(data.status);

  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6 sm:space-y-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          href={`/eventos/${data.eventSlug}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Voltar para a galeria</span>
        </Link>
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
      </div>

      <Card>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <span>Pedido</span>
              <span className="font-mono tabular-nums text-foreground">
                {data.orderCode}
              </span>
            </CardTitle>
            <span className="font-mono text-lg font-semibold text-primary tabular-nums sm:text-xl">
              {formatBrl(data.totalCents)}
            </span>
          </div>
          <CardDescription className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>{data.eventTitle}</span>
            <span aria-hidden="true">·</span>
            <span>Por {data.photographerName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {data.items.length}{" "}
              {data.items.length === 1 ? "foto" : "fotos"}
            </span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {data.status === "pending" && (
            <div className="space-y-5">
              <div className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-subtle p-3.5 text-xs leading-relaxed text-warning">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Aguardando pagamento via Pix. Esta página atualiza
                  automaticamente assim que o pagamento for confirmado.
                </span>
              </div>

              {initialQrBase64 && (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-secondary/40 p-5">
                  <div className="rounded-xl border border-border bg-white p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={initialQrBase64}
                      alt="QR Code Pix para pagamento do pedido"
                      className="h-48 w-48 object-contain"
                    />
                  </div>
                  <span className="text-center text-xs text-muted-foreground">
                    Escaneie o QR Code com o aplicativo do seu banco
                  </span>
                </div>
              )}

              {data.pixQrCode && (
                <div className="space-y-3">
                  <Button
                    type="button"
                    size="lg"
                    className={`h-12 w-full text-sm font-semibold transition-colors duration-150 ease-out ${
                      copied
                        ? "bg-success text-success-foreground hover:bg-success/90"
                        : ""
                    }`}
                    onClick={() => void handleCopyPix(data.pixQrCode!)}
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 shrink-0" />
                        Código Pix copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 shrink-0" />
                        Copiar código Pix (Copia e Cola)
                      </>
                    )}
                  </Button>

                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">
                      Código Pix Copia e Cola
                    </p>
                    <div className="rounded-lg border border-border bg-secondary/50 p-3 font-mono text-[11px] leading-relaxed break-all select-all text-muted-foreground">
                      {data.pixQrCode}
                    </div>
                  </div>
                </div>
              )}

              {/* Miniaturas das fotos incluídas no pedido */}
              {data.items.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      Fotos incluídas no pedido
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {data.items.length}{" "}
                      {data.items.length === 1 ? "item" : "itens"}
                    </span>
                  </div>
                  <div className="divide-y divide-border rounded-lg border border-border bg-background">
                    {data.items.map((item) => (
                      <div
                        key={item.orderItemId}
                        className="flex items-center justify-between gap-3 p-2.5 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {item.thumbUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumbUrl}
                              alt={item.filename}
                              className="h-12 w-16 shrink-0 rounded-sm border border-border object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary text-muted-foreground">
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}
                          <p className="truncate font-medium text-foreground">
                            {item.filename}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-semibold text-foreground tabular-nums">
                          {formatBrl(item.unitPriceCents)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.provider === "mock" && (
                <div className="space-y-2.5 rounded-lg border border-dashed border-border bg-secondary/30 p-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Simulador Local (<span className="font-mono">PAYMENT_PROVIDER=&quot;mock&quot;</span>):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      className="min-h-11 sm:min-h-9"
                      disabled={mockBusy}
                      onClick={() => void triggerMockAction("approve")}
                    >
                      Simular Pix Pago
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-11 sm:min-h-9"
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
              <div className="flex items-start gap-2.5 rounded-lg border border-success-border bg-success-subtle p-4 text-sm text-success">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {data.status === "late_approved"
                      ? "Pagamento aprovado tardiamente!"
                      : "Pagamento confirmado!"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-foreground/85">
                    Suas{" "}
                    <strong className="font-mono tabular-nums">
                      {data.items.length}
                    </strong>{" "}
                    {data.items.length === 1
                      ? "foto está liberada"
                      : "fotos estão liberadas"}{" "}
                    para download individual em alta resolução.
                  </p>
                </div>
              </div>

              {downloadError && (
                <div
                  role="alert"
                  className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-xs text-error"
                >
                  {downloadError}
                </div>
              )}

              <div className="divide-y divide-border rounded-lg border border-border bg-background">
                {data.items.map((item) => {
                  const exhausted = item.downloadCount >= item.maxDownloads;
                  const canDownload =
                    item.grantReady && !item.grantRevoked && !exhausted;
                  const isBusy = downloadingItemId === item.orderItemId;

                  return (
                    <div
                      key={item.orderItemId}
                      className="flex flex-col gap-3 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {item.thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbUrl}
                            alt={item.filename}
                            className="h-12 w-16 shrink-0 rounded-sm border border-border object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary text-muted-foreground">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate font-medium text-foreground">
                            {item.filename}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {formatBrl(item.unitPriceCents)} ·{" "}
                            {item.grantRevoked
                              ? "Download revogado"
                              : exhausted
                                ? `Limite atingido (${item.downloadCount}/${item.maxDownloads})`
                                : `Downloads: ${item.downloadCount}/${item.maxDownloads}`}
                          </p>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant={canDownload ? "default" : "outline"}
                        className="h-11 w-full shrink-0 sm:h-9 sm:w-auto"
                        disabled={!canDownload || isBusy}
                        onClick={() =>
                          void handleDownloadOriginal(item.orderItemId)
                        }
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

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/60 px-3.5 py-2 text-xs">
                <span className="text-muted-foreground">
                  Precisa acessar de outro aparelho?
                </span>
                <Link
                  href="/meus-pedidos"
                  className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary transition-colors duration-150 ease-out hover:underline sm:min-h-9"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Reenviar link por e-mail
                </Link>
              </div>

              {data.provider === "mock" && (
                <div className="space-y-2.5 rounded-lg border border-dashed border-border bg-secondary/30 p-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Simular Pós-Venda / Disputa (Local):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-11 sm:min-h-9"
                      disabled={mockBusy}
                      onClick={() => void triggerMockAction("disputed_med")}
                    >
                      Simular Disputa MED
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="min-h-11 sm:min-h-9"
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
            <div className="flex items-start gap-2.5 rounded-lg border border-error-border bg-error-subtle p-4 text-sm text-error">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  {data.status === "disputed_med"
                    ? "Pedido em análise (MED)"
                    : data.status === "refunded"
                      ? "Pedido estornado"
                      : "Pedido em disputa"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-foreground/85">
                  Os links de download associados a este pedido foram
                  automaticamente revogados.
                </p>
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="space-y-3 rounded-lg border border-error-border bg-error-subtle p-4 text-sm text-error">
              <p className="font-semibold">Pedido cancelado</p>
              <p className="text-xs leading-relaxed text-foreground/85">
                Este pedido foi cancelado e não pode mais ser pago.
              </p>
              <Link
                href={`/eventos/${data.eventSlug}`}
                className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Voltar à galeria para gerar novo pedido
              </Link>
            </div>
          )}

          {data.status === "expired" && (
            <div className="space-y-3 rounded-lg border border-border bg-secondary p-4 text-sm text-foreground">
              <p className="font-medium">
                O QR Code Pix deste pedido expirou após 30 minutos.
              </p>
              <Link
                href={`/eventos/${data.eventSlug}`}
                className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-primary transition-colors duration-150 ease-out hover:underline"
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
