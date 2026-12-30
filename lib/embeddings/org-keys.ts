/**
 * Legacy app-minted Path embeddings keys (`emb_`). Hash at rest, sealed
 * plaintext so the app can still send them while the embeddings host uses the
 * deprecated auth callback. New keys are minted on the embeddings service and
 * stored on `organizations.embeddings_host_api_key_ciphertext`.
 */

import crypto from "crypto";
import { openSealedString, sealString } from "@/lib/crypto/seal";
import { resolveOrgEmbeddingsHostKey } from "@/lib/embeddings/org-host-key";
import { hashApiKey } from "@/lib/pow-api/api-key-hash";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const EMBEDDINGS_API_KEY_PREFIX = "emb_";
export const DEFAULT_EMBEDDINGS_MONTHLY_LIMIT = 100_000;

export type EmbeddingsApiKeyRow = {
  id: string;
  organization_id: string;
  key_hash: string;
  key_prefix: string;
  last_four: string;
  key_ciphertext: string;
  monthly_limit: number;
  period_start: string;
  period_used: number;
  is_active: boolean;
  created_at: string;
};

export type MintedEmbeddingsApiKey = {
  plaintext: string;
  keyHash: string;
  keyPrefix: string;
  lastFour: string;
  ciphertext: string;
};

export type EmbeddingsAuthorizeOk = {
  ok: true;
  organization_id: string | null;
  remaining: number | null;
  limit: number | null;
  platform?: boolean;
};

export type EmbeddingsAuthorizeFail = {
  ok: false;
  status: 401 | 429;
  code: "unauthorized" | "usage_limit_reached";
  message: string;
};

export function isMissingEmbeddingsApiKeysTable(error: {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
} | null): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = `${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`.toLowerCase();
  return (
    msg.includes("embeddings_api_keys") &&
    (msg.includes("does not exist") ||
      msg.includes("schema cache") ||
      msg.includes("could not find") ||
      msg.includes("relation"))
  );
}

function lastFour(secret: string): string {
  return secret.slice(-4);
}

export function mintEmbeddingsApiKeyPlaintext(): string {
  return `${EMBEDDINGS_API_KEY_PREFIX}${crypto.randomBytes(24).toString("hex")}`;
}

export async function mintEmbeddingsApiKey(
  seal: (plaintext: string) => string = sealString,
): Promise<MintedEmbeddingsApiKey> {
  const plaintext = mintEmbeddingsApiKeyPlaintext();
  const keyHash = await hashApiKey(plaintext);
  return {
    plaintext,
    keyHash,
    keyPrefix: plaintext.slice(0, 12),
    lastFour: lastFour(plaintext),
    ciphertext: seal(plaintext),
  };
}

export function embeddingsPeriodNeedsReset(
  periodStart: string | Date | null | undefined,
  now: Date = new Date(),
): boolean {
  const start = periodStart instanceof Date ? periodStart : new Date(String(periodStart || ""));
  if (Number.isNaN(start.getTime())) return true;
  return (
    start.getUTCFullYear() !== now.getUTCFullYear() ||
    start.getUTCMonth() !== now.getUTCMonth()
  );
}

export function embeddingsRemaining(limit: number, used: number): number {
  const cap = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 0;
  const spent = Number.isFinite(used) ? Math.max(0, Math.floor(used)) : 0;
  return Math.max(0, cap - spent);
}

export function evaluateEmbeddingsAuthorization(input: {
  row: Pick<
    EmbeddingsApiKeyRow,
    "is_active" | "monthly_limit" | "period_start" | "period_used" | "organization_id"
  > | null;
  now?: Date;
}):
  | {
      ok: true;
      organization_id: string;
      remaining: number;
      limit: number;
      periodStart: string;
      periodUsed: number;
    }
  | EmbeddingsAuthorizeFail {
  const row = input.row;
  if (!row || row.is_active !== true) {
    return { ok: false, status: 401, code: "unauthorized", message: "Invalid embeddings API key" };
  }
  const now = input.now ?? new Date();
  const reset = embeddingsPeriodNeedsReset(row.period_start, now);
  const periodStart = reset ? now.toISOString() : row.period_start;
  const periodUsed = reset ? 0 : row.period_used;
  const limit = Math.max(0, Math.floor(Number(row.monthly_limit) || 0));
  if (periodUsed >= limit) {
    return {
      ok: false,
      status: 429,
      code: "usage_limit_reached",
      message: "Embeddings monthly usage cap exceeded",
    };
  }
  const nextUsed = periodUsed + 1;
  return {
    ok: true,
    organization_id: row.organization_id,
    remaining: embeddingsRemaining(limit, nextUsed),
    limit,
    periodStart,
    periodUsed: nextUsed,
  };
}

function timingSafeEqualString(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export function isPlatformEmbeddingsApiKey(
  apiKey: string,
  platformKey: string | null | undefined = process.env.FLOWCFG_EMBEDDINGS_API_KEY,
): boolean {
  const provided = String(apiKey || "").trim();
  const expected = String(platformKey || "").trim();
  if (!provided || !expected) return false;
  return timingSafeEqualString(provided, expected);
}

function asRow(raw: Record<string, unknown> | null | undefined): EmbeddingsApiKeyRow | null {
  if (!raw || typeof raw.id !== "string") return null;
  return {
    id: String(raw.id),
    organization_id: String(raw.organization_id || ""),
    key_hash: String(raw.key_hash || ""),
    key_prefix: String(raw.key_prefix || EMBEDDINGS_API_KEY_PREFIX),
    last_four: String(raw.last_four || ""),
    key_ciphertext: String(raw.key_ciphertext || ""),
    monthly_limit: Number(raw.monthly_limit) || 0,
    period_start: String(raw.period_start || ""),
    period_used: Number(raw.period_used) || 0,
    is_active: raw.is_active === true,
    created_at: String(raw.created_at || ""),
  };
}

export async function authorizeEmbeddingsApiKey(input: {
  apiKey: string;
  now?: Date;
}): Promise<EmbeddingsAuthorizeOk | EmbeddingsAuthorizeFail> {
  const apiKey = String(input.apiKey || "").trim();
  if (!apiKey) {
    return { ok: false, status: 401, code: "unauthorized", message: "Invalid embeddings API key" };
  }
  if (isPlatformEmbeddingsApiKey(apiKey)) {
    return { ok: true, organization_id: null, remaining: null, limit: null, platform: true };
  }
  if (!apiKey.startsWith(EMBEDDINGS_API_KEY_PREFIX)) {
    return { ok: false, status: 401, code: "unauthorized", message: "Invalid embeddings API key" };
  }
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, status: 401, code: "unauthorized", message: "Invalid embeddings API key" };
  }
  try {
    const admin = createAdminClient();
    const keyHash = await hashApiKey(apiKey);
    const { data, error } = await admin
      .from("embeddings_api_keys")
      .select(
        "id, organization_id, key_hash, key_prefix, last_four, key_ciphertext, monthly_limit, period_start, period_used, is_active, created_at",
      )
      .eq("key_hash", keyHash)
      .maybeSingle();
    if (error) {
      if (isMissingEmbeddingsApiKeysTable(error)) {
        return { ok: false, status: 401, code: "unauthorized", message: "Invalid embeddings API key" };
      }
      throw error;
    }
    const row = asRow(data as Record<string, unknown> | null);
    const verdict = evaluateEmbeddingsAuthorization({ row, now: input.now });
    if (!verdict.ok) return verdict;
    if (!row) {
      return { ok: false, status: 401, code: "unauthorized", message: "Invalid embeddings API key" };
    }
    const { error: updateError } = await admin
      .from("embeddings_api_keys")
      .update({
        period_start: verdict.periodStart,
        period_used: verdict.periodUsed,
      })
      .eq("id", row.id);
    if (updateError && !isMissingEmbeddingsApiKeysTable(updateError)) {
      throw updateError;
    }
    return {
      ok: true,
      organization_id: verdict.organization_id,
      remaining: verdict.remaining,
      limit: verdict.limit,
    };
  } catch (err) {
    if (isMissingEmbeddingsApiKeysTable(err as { code?: string; message?: string })) {
      return { ok: false, status: 401, code: "unauthorized", message: "Invalid embeddings API key" };
    }
    throw err;
  }
}

function platformEmbeddingsApiKey(): string | null {
  const key = String(process.env.FLOWCFG_EMBEDDINGS_API_KEY || "").trim();
  return key || null;
}

export async function resolveOrgEmbeddingsApiKey(
  organizationId: string | null | undefined,
): Promise<string | null> {
  const orgId = String(organizationId || "").trim();
  const platform = platformEmbeddingsApiKey();
  if (!orgId || !isSupabaseAdminConfigured()) return platform;
  const hostKey = await resolveOrgEmbeddingsHostKey(orgId);
  if (hostKey) return hostKey;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("embeddings_api_keys")
      .select("key_ciphertext, is_active")
      .eq("organization_id", orgId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) {
      return platform;
    }
    const sealed = String((data as { key_ciphertext?: unknown }).key_ciphertext || "");
    if (!sealed) return platform;
    try {
      const opened = openSealedString(sealed).trim();
      return opened || platform;
    } catch {
      return platform;
    }
  } catch {
    return platform;
  }
}

export async function resolveEmbeddingsBearerForPersist(input: {
  organizationId?: string | null;
  flowId?: string | null;
  ownerUserId?: string | null;
}): Promise<string | null> {
  if (!isSupabaseAdminConfigured()) return platformEmbeddingsApiKey();
  let organizationId = String(input.organizationId || "").trim();
  try {
    const admin = createAdminClient();
    if (!organizationId && input.flowId) {
      const { data } = await admin
        .from("verify_flows")
        .select("organization_id")
        .eq("id", String(input.flowId))
        .maybeSingle();
      organizationId = String((data as { organization_id?: unknown } | null)?.organization_id || "").trim();
    }
    if (!organizationId && input.ownerUserId) {
      const { data } = await admin
        .from("profiles")
        .select("organization_id")
        .eq("id", String(input.ownerUserId))
        .maybeSingle();
      organizationId = String((data as { organization_id?: unknown } | null)?.organization_id || "").trim();
    }
  } catch {
    return platformEmbeddingsApiKey();
  }
  if (!organizationId) return platformEmbeddingsApiKey();
  return resolveOrgEmbeddingsApiKey(organizationId);
}
