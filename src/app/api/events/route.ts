import { NextResponse } from "next/server";
import { listPublishedPublicEvents } from "@/modules/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || undefined;

  const events = await listPublishedPublicEvents(q);
  return NextResponse.json({ events });
}
