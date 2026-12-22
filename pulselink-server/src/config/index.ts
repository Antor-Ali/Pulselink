import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  DB_NAME: z.string().min(1, "DB_NAME is required").default("pulselink"),
  CLIENT_URL: z.string().url().default("http://localhost:3000"),
  // Optional comma-separated list, e.g. "http://localhost:3000,https://app.example.com"
  ALLOWED_ORIGINS: z.string().optional(),
  BETTER_AUTH_SECRET: z.string().min(16, "BETTER_AUTH_SECRET is required"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:5000"),
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().optional(),
// Optional: server-side only. Never expose to frontend. Empty string treated as missing.
  IMAGEBB_API_KEY: z.string().trim().min(1).optional().or(z.literal("")),
  // Payment demo fallback (used when SSLcommerz keys are not configured).
  PAYMENT_DEMO: z.enum(["true", "false"]).default("true"),
  APP_URL: z.string().url().optional(),
  // Optional AI provider (OpenAI-compatible chat completions endpoint).
  AI_API_URL: z.string().url().optional(),
  AI_API_KEY: z.string().trim().min(1).optional().or(z.literal("")),
  AI_MODEL: z.string().trim().min(1).default("gpt-4o-mini"),

  // SSLcommerz (required for funding; Stripe is not used).
  SSLCOMMERZ_STORE_ID: z.string().trim().min(1).optional().or(z.literal("")),
  SSLCOMMERZ_STORE_PASSWORD: z.string().trim().min(1).optional().or(z.literal("")),
  SSLCOMMERZ_IS_LIVE: z.enum(["true", "false"]).default("false"),
  SSLCOMMERZ_SUCCESS_URL: z.string().url().optional().or(z.literal("")),
  SSLCOMMERZ_FAIL_URL: z.string().url().optional().or(z.literal("")),
  SSLCOMMERZ_CANCEL_URL: z.string().url().optional().or(z.literal("")),
  SSLCOMMERZ_IPN_URL: z.string().url().optional().or(z.literal("")),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Do not print environment values. Only report which fields are invalid.
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const parseOrigins = (value?: string): string[] => {
  if (!value) return [];
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const allowedOrigins = parseOrigins(parsed.data.ALLOWED_ORIGINS);
const trustedOrigins = parseOrigins(parsed.data.BETTER_AUTH_TRUSTED_ORIGINS);
const origins = allowedOrigins.length > 0 ? allowedOrigins : [parsed.data.CLIENT_URL];
const authTrustedOrigins = trustedOrigins.length > 0 ? trustedOrigins : origins;

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  mongodbUri: parsed.data.MONGODB_URI,
  dbName: parsed.data.DB_NAME,
  clientUrl: parsed.data.CLIENT_URL,
  allowedOrigins: origins,
  betterAuthSecret: parsed.data.BETTER_AUTH_SECRET,
  betterAuthUrl: parsed.data.BETTER_AUTH_URL,
  betterAuthTrustedOrigins: authTrustedOrigins,
imagebbApiKey: parsed.data.IMAGEBB_API_KEY || undefined,
  sslcommerzStoreId: parsed.data.SSLCOMMERZ_STORE_ID || undefined,
  sslcommerzStorePassword: parsed.data.SSLCOMMERZ_STORE_PASSWORD || undefined,
  sslcommerzIsLive: parsed.data.SSLCOMMERZ_IS_LIVE,
  sslcommerzSuccessUrl: parsed.data.SSLCOMMERZ_SUCCESS_URL || undefined,
  sslcommerzFailUrl: parsed.data.SSLCOMMERZ_FAIL_URL || undefined,
  sslcommerzCancelUrl: parsed.data.SSLCOMMERZ_CANCEL_URL || undefined,
  sslcommerzIpnUrl: parsed.data.SSLCOMMERZ_IPN_URL || undefined,
  paymentDemo: parsed.data.PAYMENT_DEMO === "true",
  appUrl: parsed.data.APP_URL || parsed.data.CLIENT_URL,
  aiApiUrl: parsed.data.AI_API_URL,
  aiApiKey: parsed.data.AI_API_KEY || undefined,
  aiModel: parsed.data.AI_MODEL,
};
