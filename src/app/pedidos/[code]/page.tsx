import { AlertTriangle, Mail } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderCheckoutView } from "@/components/order-checkout-view";
import { PublicHeader } from "@/components/public-header";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PedidoByCodePage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ token?: string; qr?: string }>;
}) {
  const { code } = await params;
  const { token, qr } = await searchParams;

  let orderId = code;
  if (!UUID_REGEX.test(code)) {
    const found = await prisma.order.findUnique({
      where: { orderCode: code.toUpperCase() },
      select: { id: true },
    });
    if (!found) {
      notFound();
    }
    orderId = found.id;
  }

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
          initialQrBase64={qr ?? null}
        />
      )}
    </div>
  );
}
