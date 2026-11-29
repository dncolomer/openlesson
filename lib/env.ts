import "server-only";
import { z } from "zod";
import { getPublicEnv } from "@/lib/env.public";

const optionalNonEmpty = z
  .string()
  .optional()
  .transform((v) => {
    const trimmed = v?.trim();
    return trimmed ? trimmed : undefined;
  });

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: optionalNonEmpty,
  NEXT_PUBLIC_SUPABASE_URL: optionalNonEmpty,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmpty,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmpty,
  FLOWCFG_EMBEDDINGS_BASE_URL: optionalNonEmpty,
  FLOWCFG_EMBEDDINGS_API_KEY: optionalNonEmpty,
  OPENROUTER_BASE_URL: optionalNonEmpty,
  OPENROUTER_JOB_MAX_USD: optionalNonEmpty,
  REGION_SIM_AI_USE: optionalNonEmpty,
  CRON_SECRET: optionalNonEmpty,
  EMBEDDINGS_INTERNAL_SECRET: optionalNonEmpty,
  OPERATOR_SECRET: optionalNonEmpty,
  ORG_SECRETS_ENCRYPTION_KEY: optionalNonEmpty,
  MCP_OAUTH_SECRET: optionalNonEmpty,
  LTI_COOKIE_SECRET: optionalNonEmpty,
  STRIPE_SECRET_KEY: optionalNonEmpty,
  STRIPE_WEBHOOK_SECRET: optionalNonEmpty,
  XAI_API_KEY: optionalNonEmpty,
  XAI_MANAGEMENT_API_KEY: optionalNonEmpty,
  XAI_TEAM_ID: optionalNonEmpty,
  AI_BASE_URL: optionalNonEmpty,
  AI_API_KEY: optionalNonEmpty,
  AI_MODEL: optionalNonEmpty,
  AI_CANVAS_ASK_MODEL: optionalNonEmpty,
  AI_CANVAS_COMMAND_MODEL: optionalNonEmpty,
  BLOB_STORE: optionalNonEmpty,
  BLOB_STORE_DIR: optionalNonEmpty,
  UPSTASH_REDIS_REST_URL: optionalNonEmpty,
  UPSTASH_REDIS_REST_TOKEN: optionalNonEmpty,
  SENTRY_DSN: optionalNonEmpty,
  OTEL_EXPORTER_OTLP_ENDPOINT: optionalNonEmpty,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const REQUIRED_PRODUCTION_ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "FLOWCFG_EMBEDDINGS_BASE_URL",
  "FLOWCFG_EMBEDDINGS_API_KEY",
  "ORG_SECRETS_ENCRYPTION_KEY",
  "CRON_SECRET",
  "MCP_OAUTH_SECRET",
  "LTI_COOKIE_SECRET",
] as const;

export function getServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  return serverEnvSchema.parse(source);
}

export function validateProductionEnv(
  source: Record<string, string | undefined> = process.env,
): { ok: boolean; missing: string[]; features: Record<string, boolean> } {
  const env = getServerEnv(source);
  const missing: string[] = [];
  for (const key of REQUIRED_PRODUCTION_ENV_KEYS) {
    if (!env[key]) missing.push(key);
  }
  return {
    ok: missing.length === 0,
    missing,
    features: {
      supabase: Boolean(
        env.NEXT_PUBLIC_SUPABASE_URL &&
          env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
          env.SUPABASE_SERVICE_ROLE_KEY,
      ),
      embeddings: Boolean(env.FLOWCFG_EMBEDDINGS_BASE_URL && env.FLOWCFG_EMBEDDINGS_API_KEY),
      stripe: Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET),
      upstashRateLimit: Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
      sentry: Boolean(env.SENTRY_DSN),
      otel: Boolean(env.OTEL_EXPORTER_OTLP_ENDPOINT),
    },
  };
}

export { getPublicEnv };
