import { NextResponse } from "next/server";
import { z } from "zod";
import { resendBuyerOrderLinks } from "@/modules/downloads";

const resendSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = resendSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "E-mail inválido." },
      { status: 400 },
    );
  }

  try {
    await resendBuyerOrderLinks(parsed.data.email);
  } catch (err) {
    console.error("[api/orders/resend] Erro ao reenviar pedidos:", err);
    return NextResponse.json(
      { error: "Não foi possível processar o reenvio no momento." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    message:
      "Se houver pedidos vinculados a este e-mail, enviamos os links de acesso para sua caixa de entrada.",
  });
}
