import { NextResponse } from "next/server";
import {
  CheckoutError,
  createGuestOrderSchema,
  createGuestPixOrder,
} from "@/modules/checkout";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createGuestOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos no checkout.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || null;

    const result = await createGuestPixOrder({
      input: parsed.data,
      ipAddress,
      userAgent,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[api/orders POST] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível criar o pedido." },
      { status: 500 },
    );
  }
}
