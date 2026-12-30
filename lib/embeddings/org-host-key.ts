/**
 * Per-organization embeddings-service key. Daniel mints `emb_…` on the
 * embeddings host and stores the sealed secret here. Server-only.
 */

import { openSealedString, sealString } from "@/lib/crypto/seal";
import { secretLastFour } from "@/lib/organization/org-backends";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { TableUpdate } from "@/lib/supabase/database.types";

export const EMBEDDINGS_HOST_KEY_COLUMNS = [
  "embeddings_host_api_key_ciphertext",
  "embeddings_host_api_key_last_four",
] as const;

export type EmbeddingsHostKeyPublic = {
  organizationId: string;
  name: string;
  slug: string;
  configured: boolean;
  lastFour: string | null;
  embeddingsHostOrgId: string | null;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isMissingEmbeddingsHostKeyColumn(error: {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
} | null): boolean {
  if (!error) return false;
  const msg = `${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`.toLowerCase();
  if (!msg.includes("embeddings_host_api_key")) return false;
  return (
    msg.includes("does not exist") ||
    msg.includes("schema cache") ||
    msg.includes("could not find") ||
    msg.includes("column")
  );
}

export async function resolveOrgEmbeddingsHostKey(
  organizationId: string | null | undefined,
): Promise<string | null> {
  const orgId = text(organizationId);
  if (!orgId || !isSupabaseAdminConfigured()) return null;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("organizations")
      .select("embeddings_host_api_key_ciphertext")
      .eq("id", orgId)
      .maybeSingle();
    if (error) {
      if (isMissingEmbeddingsHostKeyColumn(error)) return null;
      return null;
    }
    const sealed = text(
      (data as { embeddings_host_api_key_ciphertext?: unknown } | null)
        ?.embeddings_host_api_key_ciphertext,
    );
    if (!sealed) return null;
    try {
      const opened = openSealedString(sealed).trim();
      return opened || null;
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

export async function listEmbeddingsHostKeyPublic(): Promise<EmbeddingsHostKeyPublic[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("organizations")
    .select(
      "id, name, slug, embeddings_host_api_key_last_four, embeddings_host_org_id, archived_at",
    )
    .is("archived_at", null)
    .order("name", { ascending: true });
  if (error) {
    if (isMissingEmbeddingsHostKeyColumn(error)) {
      const fallback = await admin
        .from("organizations")
        .select("id, name, slug, archived_at")
        .is("archived_at", null)
        .order("name", { ascending: true });
      return (fallback.data || []).map((row) => ({
        organizationId: String((row as { id: string }).id),
        name: String((row as { name?: string }).name || ""),
        slug: String((row as { slug?: string }).slug || ""),
        configured: false,
        lastFour: null,
        embeddingsHostOrgId: null,
      }));
    }
    throw error;
  }
  return (data || []).map((row) => {
    const rec = row as Record<string, unknown>;
    const lastFour = text(rec.embeddings_host_api_key_last_four) || null;
    return {
      organizationId: String(rec.id),
      name: String(rec.name || ""),
      slug: String(rec.slug || ""),
      configured: Boolean(lastFour),
      lastFour,
      embeddingsHostOrgId: text(rec.embeddings_host_org_id) || null,
    };
  });
}

export async function setOrgEmbeddingsHostKey(input: {
  organizationId: string;
  secret: string;
  embeddingsHostOrgId?: string | null;
}): Promise<EmbeddingsHostKeyPublic> {
  const organizationId = text(input.organizationId);
  const secret = text(input.secret);
  if (!organizationId) throw new Error("organization_id is required");
  if (!secret) throw new Error("An embeddings-service key is required");
  if (!secret.startsWith("emb_")) {
    throw new Error("Embeddings-service keys start with emb_");
  }
  if (!isSupabaseAdminConfigured()) throw new Error("Database is not configured");
  const admin = createAdminClient();
  const lastFour = secretLastFour(secret);
  const patch: TableUpdate<"organizations"> = {
    embeddings_host_api_key_ciphertext: sealString(secret),
    embeddings_host_api_key_last_four: lastFour,
    updated_at: new Date().toISOString(),
  };
  if (input.embeddingsHostOrgId !== undefined) {
    patch.embeddings_host_org_id = text(input.embeddingsHostOrgId) || null;
  }
  const { data, error } = await admin
    .from("organizations")
    .update(patch)
    .eq("id", organizationId)
    .select("id, name, slug, embeddings_host_api_key_last_four, embeddings_host_org_id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Organization not found");
  const rec = data as Record<string, unknown>;
  return {
    organizationId: String(rec.id),
    name: String(rec.name || ""),
    slug: String(rec.slug || ""),
    configured: true,
    lastFour: text(rec.embeddings_host_api_key_last_four) || lastFour,
    embeddingsHostOrgId: text(rec.embeddings_host_org_id) || null,
  };
}
