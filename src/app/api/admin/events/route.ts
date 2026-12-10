import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/modules/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const events = await prisma.event.findMany({
    where: { deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    take: 50,
    include: {
      photographer: { select: { displayName: true } },
      _count: {
        select: { photos: { where: { deletedAt: null } } },
      },
    },
  });

  return NextResponse.json({
    events: events.map((ev) => ({
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      status: ev.status,
      isPrivate: ev.isPrivate,
      eventDate: ev.eventDate.toISOString(),
      locationCity: ev.locationCity,
      locationState: ev.locationState,
      photographerName: ev.photographer.displayName,
      photosCount: ev._count.photos,
    })),
  });
}
