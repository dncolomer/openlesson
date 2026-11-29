import crypto from "crypto";
import { errorResponse } from "@/lib/pow-api/auth";
import {
  DEFAULT_API_KEY_SCOPES,
  parseRequestedApiKeyScopes,
} from "@/lib/pow-api/scopes";
import type { ApiKeyScope, AuthContext } from "@/lib/pow-api/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@/lib/domain/types";

const MAX_KEYS_PER_ORG = 10;
const DEFAULT_RATE_LIMIT = 120;

export type PresentedAgentApiKey = {
  id: string;
  label: string | null;
  key_prefix: string;
  scopes: ApiKeyScope[];
  rate_limit: number | null;
  is_active: boolean | null;
  created_at: string | null;
  last_used_at: string | null;
  expires_at: string | null;
  organization_id: string | null;
};

function presentKey(row: Record<string, unknown>): PresentedAgentApiKey {
  return {
    id: String(row.id || ""),
    label: typeof row.label === "string" ? row.label : null,
    key_prefix: String(row.key_prefix || ""),
    scopes: Array.isArray(row.scopes) ? (row.scopes as ApiKeyScope[]) : DEFAULT_API_KEY_SCOPES,
    rate_limit: typeof row.rate_limit === "number" ? row.rate_limit : DEFAULT_RATE_LIMIT,
    is_active: row.is_active === true,
    created_at: typeof row.created_at === "string" ? row.created_at : null,
    last_used_at: typeof row.last_used_at === "string" ? row.last_used_at : null,
    expires_at: typeof row.expires_at === "string" ? row.expires_at : null,
    organization_id: typeof row.organization_id === "string" ? row.organization_id : null,
  };
}

export async function listOrgApiKeys(organizationId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("agent_api_keys")
    .select(
      "id, label, key_prefix, scopes, rate_limit, is_active, created_at, last_used_at, expires_at, organization_id",
    )
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });
  if (error) {
    return errorResponse(500, "internal_error", "Failed to list API keys");
  }
  return { keys: (data || []).map((row) => presentKey(row as Record<string, unknown>)) };
}

export async function createOrgApiKey(input: {
  auth: AuthContext;
  organizationId: string;
  body: Record<string, unknown>;
}) {
  const label = input.body.label;
  if (label !== undefined && (typeof label !== "string" || label.length > 128)) {
    return errorResponse(400, "validation_error", "Label must be a string with at most 128 characters");
  }
  const parsedScopes = parseRequestedApiKeyScopes(input.body.scopes);
  if (!parsedScopes.ok) {
    return errorResponse(400, "validation_error", parsedScopes.message);
  }
  const expiresInDays = input.body.expires_in_days ?? input.body.expiresInDays;
  if (expiresInDays !== undefined) {
    if (
      typeof expiresInDays !== "number" ||
      !Number.isInteger(expiresInDays) ||
      expiresInDays < 1 ||
      expiresInDays > 365
    ) {
      return errorResponse(
        400,
        "validation_error",
        "expires_in_days must be an integer between 1 and 365",
      );
    }
  }
  const ownerUserId = String(input.auth.user_id || "").trim();
  if (!ownerUserId) {
    return errorResponse(400, "validation_error", "API key has no owning user");
  }
  const admin = createAdminClient();
  const { count, error: countError } = await admin
    .from("agent_api_keys")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", input.organizationId)
    .eq("is_active", true);
  if (countError) {
    return errorResponse(500, "internal_error", "Failed to check key limit");
  }
  if ((count ?? 0) >= MAX_KEYS_PER_ORG) {
    return errorResponse(
      403,
      "forbidden",
      `You may have at most ${MAX_KEYS_PER_ORG} active API keys. Revoke an existing key first.`,
    );
  }
  const rawKey = `sk_${crypto.randomBytes(24).toString("hex")}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = rawKey.substring(0, 12);
  const expiresAt =
    typeof expiresInDays === "number"
      ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString()
      : null;
  const { data: inserted, error: insertError } = await admin
    .from("agent_api_keys")
    .insert({
      user_id: ownerUserId,
      organization_id: input.organizationId,
      key_hash: keyHash,
      key_prefix: keyPrefix,
      label: typeof label === "string" ? label : null,
      scopes: parsedScopes.scopes,
      rate_limit: DEFAULT_RATE_LIMIT,
      is_active: true,
      expires_at: expiresAt,
    })
    .select("id, label, key_prefix, scopes, rate_limit, created_at, expires_at, organization_id")
    .single();
  if (insertError || !inserted) {
    return errorResponse(500, "internal_error", "Failed to create API key");
  }
  return {
    key: {
      ...presentKey(inserted as Record<string, unknown>),
      secret: rawKey,
    },
  };
}

export async function updateOrgApiKeyScopes(input: {
  organizationId: string;
  keyId: string;
  body: Record<string, unknown>;
}) {
  if (!isUuid(input.keyId)) {
    return errorResponse(400, "validation_error", "Invalid key ID format");
  }
  const parsedScopes = parseRequestedApiKeyScopes(input.body.scopes);
  if (!parsedScopes.ok) {
    return errorResponse(400, "validation_error", parsedScopes.message);
  }
  const admin = createAdminClient();
  const { data: existing, error: lookupError } = await admin
    .from("agent_api_keys")
    .select("id, is_active, organization_id")
    .eq("id", input.keyId)
    .eq("organization_id", input.organizationId)
    .maybeSingle();
  if (lookupError || !existing) {
    return errorResponse(404, "not_found", "API key not found");
  }
  if (!existing.is_active) {
    return errorResponse(400, "validation_error", "Cannot update scopes on a revoked key");
  }
  const { data: updated, error: updateError } = await admin
    .from("agent_api_keys")
    .update({ scopes: parsedScopes.scopes })
    .eq("id", input.keyId)
    .eq("organization_id", input.organizationId)
    .select("id, label, key_prefix, scopes, rate_limit, is_active, created_at, last_used_at, expires_at, organization_id")
    .single();
  if (updateError || !updated) {
    return errorResponse(500, "internal_error", "Failed to update API key scopes");
  }
  return { key: presentKey(updated as Record<string, unknown>) };
}

export async function revokeOrgApiKey(input: {
  organizationId: string;
  keyId: string;
}) {
  if (!isUuid(input.keyId)) {
    return errorResponse(400, "validation_error", "Invalid key ID format");
  }
  const admin = createAdminClient();
  const { data: existing, error: lookupError } = await admin
    .from("agent_api_keys")
    .select("id, is_active, organization_id")
    .eq("id", input.keyId)
    .eq("organization_id", input.organizationId)
    .maybeSingle();
  if (lookupError || !existing) {
    return errorResponse(404, "not_found", "API key not found");
  }
  if (!existing.is_active) {
    return errorResponse(400, "validation_error", "API key is already revoked");
  }
  const { error: updateError } = await admin
    .from("agent_api_keys")
    .update({ is_active: false })
    .eq("id", input.keyId)
    .eq("organization_id", input.organizationId);
  if (updateError) {
    return errorResponse(500, "internal_error", "Failed to revoke API key");
  }
  return { deleted: true, key_id: input.keyId };
}
