import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth";
import { listAdminRemovalRequests } from "@/modules/takedown";

export async function GET() {
  const session = await getServerSession();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const requests = await listAdminRemovalRequests();
  return NextResponse.json({ requests });
}
