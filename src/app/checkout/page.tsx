"use client";

import {
  ArrowLeft,
  ImageIcon,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { PublicHeader } from "@/components/public-header";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartStore } from "@/lib/cart-store";

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const eventId = useCartStore((s) => s.eventId);
  const eventSlug = useCartStore((s) => s.eventSlug);
  const eventTitle = useCartStore((s) => s.eventTitle);
  const cartItems = useCartStore((s) => s.items);
  const removePhoto = useCartStore((s) => s.removePhoto);
  const clearCart = useCartStore((s) => s.clearCart);

  const cartList = useMemo(() => Object.values(cartItems), [cartItems]);
  const totalCents = useMemo(
    () => cartList.reduce((acc, item) => acc + item.priceCents, 0),
    [cartList],
  );

  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerCpf, setBuyerCpf] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hydrated = useSyncExternalStore(
    (onStoreChange) => useCartStore.persist.onFinishHydration(onStoreChange),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!eventId || cartList.length === 0) return;
    setError(null);
    setBusy(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          photoIds: cartList.map((i) => i.id),
          buyerName,
          buyerEmail,
          buyerCpf,
          buyerPhone: buyerPhone || null,
          acceptedTerms,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Não foi possível gerar o Pix.");
        setBusy(false);
        return;
      }

      clearCart();
      const targetCode = data.orderCode || data.orderId;
      const qrParam = data.pixQrCodeBase64
        ? `&qr=${encodeURIComponent(data.pixQrCodeBase64)}`
        : "";
      router.push(
        `/pedidos/${targetCode}?token=${encodeURIComponent(data.accessToken)}${qrParam}`,
      );
    } catch {
      setError("Erro de conexão ao criar o pedido.");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <PublicHeader />

      <main className="mx-auto max-w-lg space-y-5 px-4 py-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <Link
            href={eventSlug ? `/eventos/${eventSlug}` : "/eventos"}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 transition-colors duration-150 ease-out hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>{eventSlug ? "Voltar à galeria" : "Explorar eventos"}</span>
          </Link>
          <Badge variant="secondary" className="gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Guest Checkout Pix
          </Badge>
        </div>

        {!hydrated ? (
          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border bg-card p-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-7 w-full" />
            </div>
            <div className="space-y-3 rounded-xl border border-border bg-card p-5">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          </div>
        ) : cartList.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5 text-primary" />}
            title="Seu carrinho está vazio"
            description="Selecione suas fotos em uma galeria para finalizar o pedido via Pix sem precisar criar conta."
            action={
              <Link
                href="/eventos"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Explorar eventos
              </Link>
            }
          />
        ) : (
          <>
            {/* Resumo das fotos selecionadas */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base sm:text-lg">
                    Resumo do pedido
                  </CardTitle>
                  <Badge variant="secondary" className="tabular-nums">
                    {cartList.length}{" "}
                    {cartList.length === 1 ? "foto" : "fotos"}
                  </Badge>
                </div>
                {eventTitle && (
                  <CardDescription>{eventTitle}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-background">
                  {cartList.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {item.thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbUrl}
                            alt="Foto selecionada"
                            className="h-12 w-16 shrink-0 rounded-sm border border-border object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary text-muted-foreground">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                            #{item.id.slice(0, 8)}
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {formatBrl(item.priceCents)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePhoto(item.id)}
                        aria-label="Remover foto do carrinho"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 ease-out hover:bg-error-subtle hover:text-error cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3.5">
                  <span className="text-sm font-medium text-muted-foreground">
                    Total Pix
                  </span>
                  <span className="text-xl font-semibold text-primary tabular-nums">
                    {formatBrl(totalCents)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Formulário Guest Checkout */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base sm:text-lg">
                  Seus dados para entrega
                </CardTitle>
                <CardDescription>
                  Enviaremos o link mágico para download em alta resolução no
                  seu e-mail assim que o Pix for confirmado.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="checkout-name">Nome completo</Label>
                    <Input
                      id="checkout-name"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Ex.: Mariana Albuquerque"
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="checkout-email">E-mail</Label>
                    <Input
                      id="checkout-email"
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="h-11"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-cpf">CPF (obrigatório Pix)</Label>
                      <Input
                        id="checkout-cpf"
                        required
                        value={buyerCpf}
                        onChange={(e) => setBuyerCpf(e.target.value)}
                        placeholder="000.000.000-00"
                        className="h-11 tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-phone">
                        WhatsApp (opcional)
                      </Label>
                      <Input
                        id="checkout-phone"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="(11) 99999-9999"
                        className="h-11 tabular-nums"
                      />
                    </div>
                  </div>

                  <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg py-1.5 text-xs leading-relaxed text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-primary"
                      required
                    />
                    <span>
                      Aceito os Termos de Uso da compra de arquivos digitais e a
                      Política de Privacidade (LGPD).
                    </span>
                  </label>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-xs text-error"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="h-12 w-full font-semibold tabular-nums"
                    disabled={busy}
                  >
                    {busy
                      ? "Gerando cobrança Pix..."
                      : `Pagar ${formatBrl(totalCents)} via Pix`}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
