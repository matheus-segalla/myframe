import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { requireActiveApiPhotographer } from "@/modules/auth";
import { buildMercadoPagoConnectUrl } from "@/modules/payments";

export async function GET() {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  if (env.PAYMENT_PROVIDER !== "mercado_pago") {
    return NextResponse.json(
      {
        error:
          "PAYMENT_PROVIDER está em 'mock'. Defina PAYMENT_PROVIDER='mercado_pago' e credenciais OAuth no .env para conectar uma conta real.",
      },
      { status: 400 },
    );
  }

  try {
    const payload = Buffer.from(
      JSON.stringify({
        photographerId: guard.profile.id,
        exp: Date.now() + 15 * 60 * 1000,
      }),
      "utf8",
    ).toString("base64url");

    const sig = createHmac("sha256", env.BETTER_AUTH_SECRET)
      .update(payload)
      .digest("base64url");

    const url = buildMercadoPagoConnectUrl(`${payload}.${sig}`);
    return NextResponse.redirect(url);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao iniciar OAuth do Mercado Pago.",
      },
      { status: 500 },
    );
  }
}
