import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/modules/auth";
import { TakedownError, resolveRemovalRequest } from "@/modules/takedown";

const resolveSchema = z.object({
  action: z.enum(["remove", "reject"]),
  resolutionNotes: z.string().trim().max(500).optional(),
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = resolveSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parâmetros inválidos." },
      { status: 400 },
    );
  }

  try {
    const result = await resolveRemovalRequest({
      requestId: id,
      adminUserId: session.user.id,
      action: parsed.data.action,
      resolutionNotes: parsed.data.resolutionNotes,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TakedownError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode },
      );
    }
    console.error("[api/admin/takedowns/resolve] Erro:", err);
    return NextResponse.json(
      { error: "Erro interno ao resolver takedown." },
      { status: 500 },
    );
  }
}
