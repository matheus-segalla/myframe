import { OrderCheckoutView } from "@/components/order-checkout-view";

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

  if (!token) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center text-sm text-muted-foreground">
        Link do pedido incompleto (token ausente).
      </main>
    );
  }

  return (
    <OrderCheckoutView
      orderId={orderId}
      token={token}
      initialQrBase64={qr || null}
    />
  );
}
