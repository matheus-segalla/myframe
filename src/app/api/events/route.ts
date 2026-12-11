import { NextResponse } from "next/server";
import { listPublishedPublicEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() || undefined;
  const modality = searchParams.get("modality")?.trim() || undefined;
  const city = searchParams.get("city")?.trim() || undefined;
  const date = searchParams.get("date")?.trim() || undefined;

  const events = await listPublishedPublicEvents({
    query,
    modality,
    city,
    date,
  });
  return NextResponse.json({ events });
}
