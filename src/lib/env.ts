import "@/lib/load-env";
import { z } from "zod";

const optionalNonEmptyString = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.string().min(1).optional(),
);

const optionalUrl = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.string().url().optional(),
);

const vercelOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : undefined;

const envSchema = z.object({
  APP_ENV: z.enum(["local", "staging", "production"]).default("local"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://myframe:myframe_local@localhost:5432/myframe?schema=public"),
  DATABASE_URL_UNPOOLED: optionalNonEmptyString,
  DIRECT_URL: optionalNonEmptyString,
  BETTER_AUTH_SECRET: z
    .string()
    .min(16)
    .default("myframe-dev-local-secret-8f4d2c9e1a6b7350f1e2d3c4b5a69788"),
  PRIVATE_EVENT_COOKIE_SECRET: optionalNonEmptyString,
  BETTER_AUTH_URL: z
    .string()
    .url()
    .default(vercelOrigin || "http://localhost:3000"),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url()
    .default(vercelOrigin || "http://localhost:3000"),
  S3_ENDPOINT: optionalUrl,
  S3_REGION: z.string().min(1).default("auto"),
  S3_ACCESS_KEY_ID: optionalNonEmptyString,
  S3_SECRET_ACCESS_KEY: optionalNonEmptyString,
  S3_BUCKET_ORIGINALS: z.string().min(1).default("originals-private"),
  S3_BUCKET_PREVIEWS: z.string().min(1).default("previews-public"),
  S3_PUBLIC_BASE_URL: optionalUrl,
  S3_FORCE_PATH_STYLE: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  EMAIL_PROVIDER: z.enum(["console", "smtp", "resend"]).default("console"),
  SMTP_HOST: z.string().default("localhost"),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().default("MyFrame <no-reply@myframe.local>"),
  PAYMENT_PROVIDER: z.enum(["mock", "mercado_pago"]).default("mock"),
  TOKEN_ENCRYPTION_KEY: optionalNonEmptyString,
  MP_ACCESS_TOKEN: optionalNonEmptyString,
  MP_CLIENT_ID: optionalNonEmptyString,
  MP_CLIENT_SECRET: optionalNonEmptyString,
  MP_REDIRECT_URI: optionalUrl,
  MP_WEBHOOK_SECRET: optionalNonEmptyString,
  FACE_RECOGNITION_PROVIDER: z
    .enum(["local", "aws_rekognition", "mock"])
    .default("local"),
  FACE_MATCH_THRESHOLD: z.coerce.number().min(0.1).max(0.99).default(0.62),
  AWS_REKOGNITION_REGION: optionalNonEmptyString,
  AWS_ACCESS_KEY_ID: optionalNonEmptyString,
  AWS_SECRET_ACCESS_KEY: optionalNonEmptyString,
});

export const env = envSchema.parse({
  APP_ENV: process.env.APP_ENV,
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
  DIRECT_URL: process.env.DIRECT_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  PRIVATE_EVENT_COOKIE_SECRET: process.env.PRIVATE_EVENT_COOKIE_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  S3_ENDPOINT: process.env.S3_ENDPOINT,
  S3_REGION: process.env.S3_REGION,
  S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,
  S3_BUCKET_ORIGINALS: process.env.S3_BUCKET_ORIGINALS,
  S3_BUCKET_PREVIEWS: process.env.S3_BUCKET_PREVIEWS,
  S3_PUBLIC_BASE_URL: process.env.S3_PUBLIC_BASE_URL,
  S3_FORCE_PATH_STYLE: process.env.S3_FORCE_PATH_STYLE,
  EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER,
  TOKEN_ENCRYPTION_KEY: process.env.TOKEN_ENCRYPTION_KEY,
  MP_ACCESS_TOKEN: process.env.MP_ACCESS_TOKEN,
  MP_CLIENT_ID: process.env.MP_CLIENT_ID,
  MP_CLIENT_SECRET: process.env.MP_CLIENT_SECRET,
  MP_REDIRECT_URI: process.env.MP_REDIRECT_URI,
  MP_WEBHOOK_SECRET: process.env.MP_WEBHOOK_SECRET,
  FACE_RECOGNITION_PROVIDER: process.env.FACE_RECOGNITION_PROVIDER,
  FACE_MATCH_THRESHOLD: process.env.FACE_MATCH_THRESHOLD,
  AWS_REKOGNITION_REGION: process.env.AWS_REKOGNITION_REGION,
  AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
});
