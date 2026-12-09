import { NextResponse } from "next/server";
import { CheckoutError, getOrderStatusWithFallback } from "@/modules/checkout";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await context.params;
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json(
      { error: "Token de acesso do pedido obrigatório." },
      { status: 400 },
    );
  }

  try {
    const data = await getOrderStatusWithFallback({
      orderId,
      accessToken: token,
    });
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/orders/[orderId]/status GET] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível consultar o pedido." },
      { status: 500 },
    );
  }
}
