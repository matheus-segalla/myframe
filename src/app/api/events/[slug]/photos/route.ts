import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getPrivateEventCookieName,
  verifyPrivateEventCookieValue,
} from "@/lib/private-event-cookie";
import { getPublicEventBySlug, listPublicEventPhotos } from "@/modules/catalog";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    return NextResponse.json({ error: "Evento não encontrado." }, { status: 404 });
  }

  if (event.isPrivate) {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(getPrivateEventCookieName(event.id))?.value;
    const unlocked = verifyPrivateEventCookieValue({
      cookieValue: cookieVal,
      eventId: event.id,
      expectedAccessCodeVersion: event.accessCodeVersion,
    });

    if (!unlocked) {
      return NextResponse.json(
        { error: "Galeria privada. Informe a senha para acessar." },
        { status: 403 },
      );
    }
  }

  const { searchParams } = new URL(request.url);
  const albumId = searchParams.get("albumId") || undefined;
  const timeBucket = searchParams.get("timeBucket") || undefined;
  const photoIdsParam = searchParams.get("photoIds");
  const photoIds = photoIdsParam
    ? photoIdsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    : undefined;
  const cursor = searchParams.get("cursor") || undefined;
  const limitRaw = Number(searchParams.get("limit") || "60");
  const limit = Number.isFinite(limitRaw) ? limitRaw : 60;

  const result = await listPublicEventPhotos({
    eventId: event.id,
    defaultPhotoPriceCents: event.defaultPhotoPriceCents,
    albumId,
    timeBucket,
    photoIds,
    cursor,
    limit,
  });

  return NextResponse.json(result);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    return NextResponse.json({ error: "Evento não encontrado." }, { status: 404 });
  }

  if (event.isPrivate) {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(getPrivateEventCookieName(event.id))?.value;
    const unlocked = verifyPrivateEventCookieValue({
      cookieValue: cookieVal,
      eventId: event.id,
      expectedAccessCodeVersion: event.accessCodeVersion,
    });

    if (!unlocked) {
      return NextResponse.json(
        { error: "Galeria privada. Informe a senha para acessar." },
        { status: 403 },
      );
    }
  }

  const body = (await request.json().catch(() => ({}))) as {
    albumId?: string;
    timeBucket?: string;
    photoIds?: string[];
    cursor?: string;
    limit?: number;
  };

  const limitRaw = Number(body.limit ?? 60);
  const limit = Number.isFinite(limitRaw) ? limitRaw : 60;

  const result = await listPublicEventPhotos({
    eventId: event.id,
    defaultPhotoPriceCents: event.defaultPhotoPriceCents,
    albumId: body.albumId || undefined,
    timeBucket: body.timeBucket || undefined,
    photoIds: Array.isArray(body.photoIds) ? body.photoIds : undefined,
    cursor: body.cursor || undefined,
    limit,
  });

  return NextResponse.json(result);
}
