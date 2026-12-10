import { NextResponse } from "next/server";
import {
  TakedownError,
  createRemovalRequest,
  createRemovalRequestSchema,
} from "@/modules/takedown";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = createRemovalRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Dados inválidos para solicitação de remoção.",
      },
      { status: 400 },
    );
  }

  try {
    const created = await createRemovalRequest({
      input: parsed.data,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json(
      {
        id: created.id,
        status: created.status,
        message:
          "Solicitação registrada com sucesso. Nossa equipe analisará o pedido em prioridade.",
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof TakedownError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode },
      );
    }
    console.error("[api/takedown] Erro:", err);
    return NextResponse.json(
      { error: "Erro interno ao registrar solicitação." },
      { status: 500 },
    );
  }
}
