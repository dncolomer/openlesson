/**
 * Guest-session storage. Verification sessions persist on `sessions` with `kind = "verify"`.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { mergeProblemPinJson, parseSessionProblemPin } from "@/lib/problems/session-pin";
import {
  guestLinkFromRow,
  hydrateUnifiedGuestRow,
  insertUnifiedSession,
  UNIFIED_SESSIONS_TABLE,
} from "@/lib/unified-sessions";

export const VERIFY_SESSIONS_TABLE = "verify_sessions" as const;

export type GuestFlowKind = "verify";

export const GUEST_SESSION_SELECT =
  "id, user_id, guest_user_id, assigned_user_id, organization_id, status, access_mode, public_token, private_token_hash, kind, identity, result, field_model, guest_link";

export const GUEST_SESSION_OPEN_SELECT =
  "id, status, assigned_user_id, guest_user_id, organization_id, user_id, access_mode, public_token, kind, guest_link";

export type GuestSessionClient = Pick<SupabaseClient, "from">;

export function sessionShellForVerifyKind(kind: unknown): "dialog" | "solo" {
  const raw = String(kind || "").trim().toLowerCase();
  if (raw === "exercise" || raw === "solo" || raw === "prompt") return "solo";
  return "dialog";
}

async function findOnUnifiedSessions(
  supabase: GuestSessionClient,
  input: {
    tokenHash?: string | null;
    publicToken?: string | null;
    id?: string | null;
    select?: string;
  },
): Promise<Record<string, unknown> | null> {
  const select = input.select || GUEST_SESSION_OPEN_SELECT;
  if (input.id) {
    const { data } = await supabase
      .from(UNIFIED_SESSIONS_TABLE)
      .select(select)
      .eq("id", input.id)
      .eq("kind", "verify")
      .maybeSingle();
    if (data) return hydrateUnifiedGuestRow(data as unknown as Record<string, unknown>);
  }
  if (input.tokenHash) {
    const { data } = await supabase
      .from(UNIFIED_SESSIONS_TABLE)
      .select(select)
      .eq("private_token_hash", input.tokenHash)
      .eq("kind", "verify")
      .maybeSingle();
    if (data) return hydrateUnifiedGuestRow(data as unknown as Record<string, unknown>);
  }
  if (input.publicToken) {
    const { data } = await supabase
      .from(UNIFIED_SESSIONS_TABLE)
      .select(select)
      .eq("public_token", input.publicToken)
      .eq("access_mode", "public")
      .eq("kind", "verify")
      .maybeSingle();
    if (data) return hydrateUnifiedGuestRow(data as unknown as Record<string, unknown>);
  }
  return null;
}

export async function findVerifySessionByToken(
  supabase: GuestSessionClient,
  tokenHash: string,
  publicToken?: string | null,
  select?: string,
): Promise<Record<string, unknown> | null> {
  return findOnUnifiedSessions(supabase, {
    tokenHash,
    publicToken,
    select,
  });
}

export async function findVerifySessionById(
  supabase: GuestSessionClient,
  id: string,
  select?: string,
): Promise<Record<string, unknown> | null> {
  return findOnUnifiedSessions(supabase, { id, select });
}

export async function insertGuestSession(
  supabase: GuestSessionClient,
  row: Record<string, unknown>,
  select = "*",
): Promise<{ data: Record<string, unknown> | null; error: { message?: string } | null }> {
  const userId = String(row.user_id || "");
  if (!userId) return { data: null, error: { message: "user_id is required" } };
  const pin = parseSessionProblemPin(row);
  const result = await insertUnifiedSession(
    supabase,
    {
      id: typeof row.id === "string" ? row.id : undefined,
      kind: "verify",
      user_id: userId,
      problem: "Verify",
      status: typeof row.status === "string" ? row.status : "pending",
      verify_flow_id: (row.flow_id as string | null) ?? (row.verify_flow_id as string | null) ?? null,
      guest_user_id: (row.guest_user_id as string | null) ?? null,
      assigned_user_id: (row.assigned_user_id as string | null) ?? null,
      organization_id: (row.organization_id as string | null) ?? null,
      private_token_hash: (row.private_token_hash as string | null) ?? null,
      public_token: (row.public_token as string | null) ?? null,
      access_mode: (row.access_mode as string | null) ?? null,
      identity: (row.identity as string | null) ?? null,
      embeddings_problem_id: pin?.embeddingsProblemId ?? null,
      embeddings_problem_version: pin?.embeddingsProblemVersion ?? null,
      guest_link: mergeProblemPinJson(guestLinkFromRow(row), pin),
    },
    select,
  );
  return {
    data: hydrateUnifiedGuestRow(result.data),
    error: result.error as { message?: string } | null,
  };
}

const SESSION_UPDATE_KEYS = new Set([
  "status",
  "user_id",
  "guest_user_id",
  "assigned_user_id",
  "organization_id",
  "identity",
  "result",
  "field_model",
  "access_mode",
  "public_token",
  "private_token_hash",
  "metadata",
  "kind",
  "problem",
  "verify_flow_id",
  "embeddings_problem_id",
  "embeddings_problem_version",
]);

/** Merge verification fields onto `sessions.guest_link` and live session columns. */
export async function updateGuestSession(
  supabase: GuestSessionClient,
  id: string,
  patch: Record<string, unknown>,
  select = "*",
): Promise<{ data: Record<string, unknown> | null; error: { message?: string } | null }> {
  const sessionId = String(id || "").trim();
  if (!sessionId) return { data: null, error: { message: "id is required" } };

  const { data: existing } = await supabase
    .from(UNIFIED_SESSIONS_TABLE)
    .select("guest_link")
    .eq("id", sessionId)
    .eq("kind", "verify")
    .maybeSingle();

  const guestLink: Record<string, unknown> = {
    ...(existing?.guest_link && typeof existing.guest_link === "object" && !Array.isArray(existing.guest_link)
      ? (existing.guest_link as Record<string, unknown>)
      : {}),
  };
  const sessionPatch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (SESSION_UPDATE_KEYS.has(key)) sessionPatch[key] = value;
    else guestLink[key] = value;
  }
  sessionPatch.guest_link = guestLink;

  const { data, error } = await supabase
    .from(UNIFIED_SESSIONS_TABLE)
    .update(sessionPatch)
    .eq("id", sessionId)
    .eq("kind", "verify")
    .select(select)
    .single();
  return {
    data: hydrateUnifiedGuestRow(data as Record<string, unknown> | null),
    error: error as { message?: string } | null,
  };
}
