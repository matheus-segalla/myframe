import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const activeTermsVersionsSchema = z.object({
  photographer_terms: z.string().default("v1.0-draft"),
  buyer_checkout_terms: z.string().default("v1.0-draft"),
  privacy_policy: z.string().default("v1.0-draft"),
  event_minors_declaration: z.string().default("v1.0-draft"),
});

export const platformSettingsSchema = z.object({
  retention_days_default: z.number().int().positive().default(90),
  sold_retention_grace_days: z.number().int().positive().default(30),
  download_grant_expiry_days: z.number().int().positive().default(30),
  download_max_attempts: z.number().int().positive().default(10),
  batch_polling_interval_ms: z.number().int().positive().default(3000),
  original_metadata_policy: z
    .enum(["preserve_original", "strip_gps", "strip_all_exif"])
    .default("preserve_original"),
  takedown_sold_original_policy: z
    .enum(["revoke_and_purge", "keep_existing_grant_until_expiry"])
    .default("keep_existing_grant_until_expiry"),
  private_event_cookie_ttl_hours: z.number().int().positive().default(24),
  active_terms_versions: activeTermsVersionsSchema.default({
    photographer_terms: "v1.0-draft",
    buyer_checkout_terms: "v1.0-draft",
    privacy_policy: "v1.0-draft",
    event_minors_declaration: "v1.0-draft",
  }),
});

export type PlatformSettingsConfig = z.infer<typeof platformSettingsSchema>;

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsConfig =
  platformSettingsSchema.parse({});

export async function getPlatformSettings(): Promise<PlatformSettingsConfig> {
  const rows = await prisma.platformSetting.findMany();
  const raw: Record<string, unknown> = {};
  for (const row of rows) {
    raw[row.key] = row.valueJson;
  }

  return platformSettingsSchema.parse(raw);
}
