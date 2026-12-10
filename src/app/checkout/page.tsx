"use client";

import { ArrowLeft, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PublicHeader } from "@/components/public-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader />

      <main className="mx-auto max-w-lg space-y-5 px-4 py-6 sm:py-10">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <Link
            href={eventSlug ? `/eventos/${eventSlug}` : "/eventos"}
            className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {eventSlug ? "Voltar à galeria" : "Explorar eventos"}
          </Link>
          <span className="inline-flex items-center gap-1 text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            Guest Checkout Pix
          </span>
        </div>

        {cartList.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShoppingBag className="h-5 w-5 text-primary" />
                Seu carrinho está vazio
              </CardTitle>
              <CardDescription>
                Selecione suas fotos em uma galeria para finalizar o pedido via
                Pix sem precisar criar conta.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/eventos"
                className="inline-flex h-10 w-full items-center justify-center rounded bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Explorar eventos
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Resumo das fotos selecionadas */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">
                  Resumo do pedido ({cartList.length}{" "}
                  {cartList.length === 1 ? "foto" : "fotos"})
                </CardTitle>
                {eventTitle && (
                  <CardDescription>{eventTitle}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="max-h-60 divide-y divide-border overflow-y-auto rounded border border-border bg-background">
                  {cartList.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-2.5 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.thumbUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbUrl}
                            alt="Foto selecionada"
                            className="h-11 w-14 rounded-xs object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            #{item.id.slice(0, 8)}
                          </p>
                          <p className="font-mono font-semibold text-foreground tabular-nums">
                            {formatBrl(item.priceCents)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePhoto(item.id)}
                        aria-label="Remover foto"
                        className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-error cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm text-muted-foreground">Total Pix</span>
                  <span className="font-mono text-xl font-semibold text-primary tabular-nums">
                    {formatBrl(totalCents)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Formulário Guest Checkout */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Seus dados para entrega</CardTitle>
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
                        className="font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-phone">WhatsApp (opcional)</Label>
                      <Input
                        id="checkout-phone"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 accent-primary"
                      required
                    />
                    <span>
                      Aceito os Termos de Uso da compra de arquivos digitais e a
                      Política de Privacidade (LGPD).
                    </span>
                  </label>

                  {error && (
                    <p className="rounded border border-error/30 bg-error/15 p-3 text-xs text-error">
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full font-semibold"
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
