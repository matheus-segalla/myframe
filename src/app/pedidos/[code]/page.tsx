import { notFound } from "next/navigation";
import { OrderCheckoutView } from "@/components/order-checkout-view";
import { PublicHeader } from "@/components/public-header";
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
      <OrderCheckoutView
        orderId={orderId}
        token={token ?? ""}
        initialQrBase64={qr ?? null}
      />
    </div>
  );
}
