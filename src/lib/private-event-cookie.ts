import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

interface PrivateEventCookiePayload {
  eventId: string;
  accessCodeVersion: number;
  exp: number;
}

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 5;

const attemptStore = new Map<string, { count: number; resetAt: number }>();

function getSecret(): string {
  return env.PRIVATE_EVENT_COOKIE_SECRET || env.BETTER_AUTH_SECRET;
}

export function getPrivateEventCookieName(eventId: string): string {
  return `mf_event_${eventId}`;
}

export function createPrivateEventCookieValue(params: {
  eventId: string;
  accessCodeVersion: number;
  ttlHours: number;
}): string {
  const payload: PrivateEventCookiePayload = {
    eventId: params.eventId,
    accessCodeVersion: params.accessCodeVersion,
    exp: Date.now() + params.ttlHours * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyPrivateEventCookieValue(params: {
  cookieValue: string | undefined;
  eventId: string;
  expectedAccessCodeVersion: number;
}): boolean {
  if (!params.cookieValue) return false;
  const parts = params.cookieValue.split(".");
  if (parts.length !== 2) return false;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  const expectedSig = createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  const bufProvided = Buffer.from(providedSig, "utf8");
  const bufExpected = Buffer.from(expectedSig, "utf8");
  if (
    bufProvided.length !== bufExpected.length ||
    !timingSafeEqual(bufProvided, bufExpected)
  ) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as PrivateEventCookiePayload;

    if (parsed.eventId !== params.eventId) return false;
    if (parsed.accessCodeVersion !== params.expectedAccessCodeVersion) return false;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) return false;

    return true;
  } catch {
    return false;
  }
}

export function checkPrivateEventUnlockRateLimit(
  ip: string,
  eventId: string,
): { allowed: boolean; retryAfterSeconds?: number } {
  const key = `${ip}:${eventId}`;
  const now = Date.now();
  const entry = attemptStore.get(key);

  if (!entry || now > entry.resetAt) {
    attemptStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true };
}

export function clearPrivateEventUnlockRateLimit(ip: string, eventId: string): void {
  attemptStore.delete(`${ip}:${eventId}`);
}
