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
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Do not print environment values. Only report which fields are invalid.
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const parseAllowedOrigins = (value?: string): string[] => {
  if (!value) return [];
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const allowedOrigins = parseAllowedOrigins(parsed.data.ALLOWED_ORIGINS);
const origins = allowedOrigins.length > 0 ? allowedOrigins : [parsed.data.CLIENT_URL];

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  mongodbUri: parsed.data.MONGODB_URI,
  dbName: parsed.data.DB_NAME,
  clientUrl: parsed.data.CLIENT_URL,
  allowedOrigins: origins,
};
