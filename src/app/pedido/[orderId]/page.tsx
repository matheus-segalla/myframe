import { AlertTriangle, Mail } from "lucide-react";
import Link from "next/link";
import { OrderCheckoutView } from "@/components/order-checkout-view";
import { PublicHeader } from "@/components/public-header";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ token?: string; qr?: string }>;
}) {
  const { orderId } = await params;
  const { token, qr } = await searchParams;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader activeRoute="orders" />

      {!token ? (
        <main className="mx-auto max-w-xl px-4 py-10 sm:py-12">
          <EmptyState
            icon={<AlertTriangle className="h-5 w-5 text-warning" />}
            title="Link do pedido incompleto"
            description="O token de acesso não foi informado na URL. Solicite o reenvio do link pelo seu e-mail de compra."
            action={
              <Link
                href="/meus-pedidos"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Mail className="h-4 w-4" />
                Reenviar link por e-mail
              </Link>
            }
          />
        </main>
      ) : (
        <OrderCheckoutView
          orderId={orderId}
          token={token}
          initialQrBase64={qr || null}
        />
      )}
    </div>
  );
}
