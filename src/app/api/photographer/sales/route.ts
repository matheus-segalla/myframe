import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireActiveApiPhotographer } from "@/modules/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const orders = await prisma.order.findMany({
    where: {
      photographerId: guard.profile.id,
      status: {
        in: ["paid", "late_approved", "refunded", "disputed_med", "disputed"],
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      event: { select: { title: true } },
      _count: { select: { items: true } },
    },
  });

  const summary = orders.reduce(
    (acc, o) => {
      if (o.status === "paid" || o.status === "late_approved") {
        acc.paidOrdersCount += 1;
        acc.grossCents += o.totalCents;
        acc.platformFeeCents += o.platformFeeCents;
        acc.netCents += o.photographerNetCents;
      }
      return acc;
    },
    { paidOrdersCount: 0, grossCents: 0, platformFeeCents: 0, netCents: 0 },
  );

  return NextResponse.json({
    summary,
    orders: orders.map((o) => ({
      id: o.id,
      orderCode: o.orderCode,
      eventTitle: o.event.title,
      buyerName: o.buyerName,
      itemsCount: o._count.items,
      totalCents: o.totalCents,
      platformFeeCents: o.platformFeeCents,
      photographerNetCents: o.photographerNetCents,
      status: o.status,
      paidAt: o.paidAt?.toISOString() ?? null,
      createdAt: o.createdAt.toISOString(),
    })),
  });
}
