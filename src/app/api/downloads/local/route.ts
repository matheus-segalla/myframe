import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { verifyLocalDemoDownloadToken } from "@/modules/downloads";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token ausente." }, { status: 400 });
  }

  const verified = verifyLocalDemoDownloadToken(token);
  if (!verified) {
    return NextResponse.json(
      { error: "Link de download inválido ou expirado." },
      { status: 403 },
    );
  }

  const demoRoot = path.resolve(process.cwd(), "public", "demo");
  const resolvedPath = path.resolve(process.cwd(), "public", verified.key);

  if (!resolvedPath.startsWith(demoRoot + path.sep)) {
    return NextResponse.json({ error: "Caminho não permitido." }, { status: 403 });
  }

  try {
    const buffer = await readFile(resolvedPath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Disposition": `attachment; filename="${verified.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Arquivo de demonstração não encontrado." },
      { status: 404 },
    );
  }
}
