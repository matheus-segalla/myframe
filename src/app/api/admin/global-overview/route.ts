import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/modules/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json(
      { error: "Acesso restrito a administradores." },
      { status: 403 },
    );
  }

  const [
    photographersByStatus,
    eventsByStatus,
    photosByStatus,
    paidOrdersAggregate,
    openTakedownsCount,
    photographers,
    events,
  ] = await Promise.all([
    prisma.photographerProfile.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.event.groupBy({
      by: ["status"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.photo.groupBy({
      by: ["status"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { status: "paid" },
      _count: { _all: true },
      _sum: {
        totalCents: true,
        platformFeeCents: true,
        photographerNetCents: true,
      },
    }),
    prisma.removalRequest.count({
      where: { status: { in: ["pending", "in_review"] } },
    }),
    prisma.photographerProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        _count: {
          select: {
            events: { where: { deletedAt: null } },
            orders: { where: { status: "paid" } },
          },
        },
      },
    }),
    prisma.event.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        photographer: { select: { id: true, displayName: true } },
        _count: {
          select: {
            photos: { where: { deletedAt: null } },
            orders: { where: { status: "paid" } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({
    stats: {
      photographers: Object.fromEntries(
        photographersByStatus.map((g) => [g.status, g._count._all]),
      ),
      events: Object.fromEntries(
        eventsByStatus.map((g) => [g.status, g._count._all]),
      ),
      photos: Object.fromEntries(
        photosByStatus.map((g) => [g.status, g._count._all]),
      ),
      paidOrdersCount: paidOrdersAggregate._count._all,
      grossRevenueCents: paidOrdersAggregate._sum.totalCents ?? 0,
      platformFeeCents: paidOrdersAggregate._sum.platformFeeCents ?? 0,
      photographerNetCents: paidOrdersAggregate._sum.photographerNetCents ?? 0,
      openTakedownsCount,
    },
    photographers: photographers.map((p) => ({
      id: p.id,
      displayName: p.displayName,
      status: p.status,
      city: p.city,
      state: p.state,
      userName: p.user.name,
      userEmail: p.user.email,
      eventsCount: p._count.events,
      paidOrdersCount: p._count.orders,
    })),
    events: events.map((ev) => ({
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      status: ev.status,
      isPrivate: ev.isPrivate,
      eventDate: ev.eventDate.toISOString(),
      locationCity: ev.locationCity,
      locationState: ev.locationState,
      photographerId: ev.photographer.id,
      photographerName: ev.photographer.displayName,
      photosCount: ev._count.photos,
      paidOrdersCount: ev._count.orders,
    })),
  });
}
