import { NextResponse } from "next/server";
import { z } from "zod";
import { DownloadError, issueDownloadUrlForOrderItem } from "@/modules/downloads";

const issueSchema = z.object({
  orderId: z.string().uuid(),
  orderItemId: z.string().uuid(),
  token: z.string().min(10),
});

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
  const parsed = issueSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parâmetros inválidos para emissão do download." },
      { status: 400 },
    );
  }

  try {
    const result = await issueDownloadUrlForOrderItem({
      orderId: parsed.data.orderId,
      orderItemId: parsed.data.orderItemId,
      accessToken: parsed.data.token,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof DownloadError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode },
      );
    }
    console.error("[api/downloads/issue] Erro:", err);
    return NextResponse.json(
      { error: "Erro interno ao gerar link de download." },
      { status: 500 },
    );
  }
}
