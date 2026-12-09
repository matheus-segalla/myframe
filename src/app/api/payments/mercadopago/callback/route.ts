import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { requireActiveApiPhotographer } from "@/modules/auth";
import { exchangeMercadoPagoCode } from "@/modules/payments";

function verifyOAuthState(
  state: string,
  expectedPhotographerId: string,
): boolean {
  const parts = state.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  const bufA = Buffer.from(sig, "utf8");
  const bufB = Buffer.from(expectedSig, "utf8");
  if (bufA.length !== bufB.length || !timingSafeEqual(bufA, bufB)) {
    return false;
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { photographerId: string; exp: number };
    return (
      data.photographerId === expectedPhotographerId && Date.now() <= data.exp
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const guard = await requireActiveApiPhotographer();
  if (!guard.ok) {
    return NextResponse.redirect(`${env.NEXT_PUBLIC_APP_URL}/login`);
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (!code || !state || !verifyOAuthState(state, guard.profile.id)) {
    return NextResponse.redirect(
      `${env.NEXT_PUBLIC_APP_URL}/fotografo?mp=error_state`,
    );
  }

  try {
    await exchangeMercadoPagoCode({
      photographerId: guard.profile.id,
      code,
    });
    return NextResponse.redirect(
      `${env.NEXT_PUBLIC_APP_URL}/fotografo?mp=connected`,
    );
  } catch (err) {
    console.error("[mp-callback] Erro OAuth:", err);
    return NextResponse.redirect(
      `${env.NEXT_PUBLIC_APP_URL}/fotografo?mp=error_exchange`,
    );
  }
}
