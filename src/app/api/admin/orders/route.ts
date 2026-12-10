import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/modules/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      event: { select: { title: true, slug: true } },
      photographer: { select: { displayName: true } },
      _count: { select: { items: true } },
    },
  });

  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      orderCode: o.orderCode,
      status: o.status,
      buyerName: o.buyerName,
      buyerEmail: o.buyerEmail,
      totalCents: o.totalCents,
      platformFeeCents: o.platformFeeCents,
      photographerNetCents: o.photographerNetCents,
      itemsCount: o._count.items,
      eventTitle: o.event.title,
      photographerName: o.photographer.displayName,
      paidAt: o.paidAt?.toISOString() ?? null,
      createdAt: o.createdAt.toISOString(),
    })),
  });
}
