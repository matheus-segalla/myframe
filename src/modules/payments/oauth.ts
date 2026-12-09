import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

interface MpOAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user_id: number | string;
}

export function buildMercadoPagoConnectUrl(state: string): string {
  if (!env.MP_CLIENT_ID || !env.MP_REDIRECT_URI) {
    throw new Error(
      "MP_CLIENT_ID e MP_REDIRECT_URI não configurados no ambiente.",
    );
  }

  const url = new URL("https://auth.mercadopago.com/authorization");
  url.searchParams.set("client_id", env.MP_CLIENT_ID);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("platform_id", "mp");
  url.searchParams.set("state", state);
  url.searchParams.set("redirect_uri", env.MP_REDIRECT_URI);
  return url.toString();
}

export async function exchangeMercadoPagoCode(params: {
  photographerId: string;
  code: string;
}): Promise<void> {
  if (!env.MP_CLIENT_ID || !env.MP_CLIENT_SECRET || !env.MP_REDIRECT_URI) {
    throw new Error("Credenciais OAuth do Mercado Pago não configuradas.");
  }

  const res = await fetch("https://api.mercadopago.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.MP_CLIENT_ID,
      client_secret: env.MP_CLIENT_SECRET,
      grant_type: "authorization_code",
      code: params.code,
      redirect_uri: env.MP_REDIRECT_URI,
    }),
  });

  const data = (await res.json()) as MpOAuthTokenResponse & { message?: string };
  if (!res.ok || !data.access_token || !data.refresh_token) {
    throw new Error(
      `Falha ao trocar código OAuth MP: ${data.message || res.status}`,
    );
  }

  const expiresAt = new Date(Date.now() + (data.expires_in || 21600) * 1000);

  await prisma.photographerProfile.update({
    where: { id: params.photographerId },
    data: {
      mpUserId: String(data.user_id),
      mpAccessTokenEnc: encryptSecret(data.access_token),
      mpRefreshTokenEnc: encryptSecret(data.refresh_token),
      mpTokenExpiresAt: expiresAt,
    },
  });
}

export async function refreshSellerToken(photographerId: string): Promise<string> {
  const profile = await prisma.photographerProfile.findUnique({
    where: { id: photographerId },
    select: {
      id: true,
      mpRefreshTokenEnc: true,
    },
  });

  if (!profile?.mpRefreshTokenEnc) {
    throw new Error("Fotógrafo não possui refresh_token do Mercado Pago.");
  }

  if (!env.MP_CLIENT_ID || !env.MP_CLIENT_SECRET) {
    throw new Error("MP_CLIENT_ID / MP_CLIENT_SECRET não configurados.");
  }

  const refreshToken = decryptSecret(profile.mpRefreshTokenEnc);

  const res = await fetch("https://api.mercadopago.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.MP_CLIENT_ID,
      client_secret: env.MP_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  const data = (await res.json()) as MpOAuthTokenResponse & { message?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(
      `Falha ao renovar token OAuth MP: ${data.message || res.status}`,
    );
  }

  const expiresAt = new Date(Date.now() + (data.expires_in || 21600) * 1000);

  await prisma.photographerProfile.update({
    where: { id: photographerId },
    data: {
      mpAccessTokenEnc: encryptSecret(data.access_token),
      ...(data.refresh_token
        ? { mpRefreshTokenEnc: encryptSecret(data.refresh_token) }
        : {}),
      mpTokenExpiresAt: expiresAt,
    },
  });

  return data.access_token;
}

export async function ensureValidSellerAccessToken(
  photographerId: string,
): Promise<string | null> {
  const profile = await prisma.photographerProfile.findUnique({
    where: { id: photographerId },
    select: {
      mpAccessTokenEnc: true,
      mpRefreshTokenEnc: true,
      mpTokenExpiresAt: true,
    },
  });

  if (!profile?.mpAccessTokenEnc) {
    return null;
  }

  const thirtyMinutesMs = 30 * 60 * 1000;
  const expiresAtMs = profile.mpTokenExpiresAt?.getTime() ?? 0;

  if (expiresAtMs > 0 && expiresAtMs - Date.now() < thirtyMinutesMs) {
    if (profile.mpRefreshTokenEnc) {
      return refreshSellerToken(photographerId);
    }
  }

  return decryptSecret(profile.mpAccessTokenEnc);
}

export async function refreshExpiringMercadoPagoTokens(): Promise<number> {
  if (env.PAYMENT_PROVIDER !== "mercado_pago") {
    return 0;
  }

  const threshold = new Date(Date.now() + 60 * 60 * 1000);
  const expiring = await prisma.photographerProfile.findMany({
    where: {
      mpRefreshTokenEnc: { not: null },
      mpTokenExpiresAt: { lte: threshold },
    },
    select: { id: true },
  });

  let refreshed = 0;
  for (const seller of expiring) {
    try {
      await refreshSellerToken(seller.id);
      refreshed += 1;
    } catch (err) {
      console.error(
        `[mp-oauth] Falha ao renovar token do fotógrafo ${seller.id}:`,
        err,
      );
    }
  }

  return refreshed;
}
