import { POW_CATALOG_VERSION, type PowCatalogVersion } from "@/lib/pow-catalog";
import type { Json } from "@/lib/supabase/database.types";
import type { AuthContext } from "./types";

/** Current persisted Proof-of-Work model. Unknown versions are rejected on write. */
export const POW_MODEL_VERSION = "pow-model-v1" as const;
export type PowModelVersion = typeof POW_MODEL_VERSION;

export const WORKSPACE_PROOF_OF_WORK_TYPES = ["tool"] as const;
export type WorkspaceProofOfWorkType = (typeof WORKSPACE_PROOF_OF_WORK_TYPES)[number];

/** Wire types accepted on upload. Binary screen/video types are refused. */
export const WORKSPACE_PROOF_OF_WORK_WIRE_TYPES = ["tool"] as const;
export type WorkspaceProofOfWorkWireType = (typeof WORKSPACE_PROOF_OF_WORK_WIRE_TYPES)[number];

const TYPE_ALIASES: Record<string, WorkspaceProofOfWorkType> = {
  tool: "tool",
};

export const PROOF_OF_WORK_MIME_BY_TYPE: Record<WorkspaceProofOfWorkType, readonly string[]> = {
  tool: ["application/json", "text/plain", "text/markdown", "text/x-markdown"],
};

const MIME_BY_TYPE: Record<WorkspaceProofOfWorkType, Set<string>> = {
  tool: new Set(PROOF_OF_WORK_MIME_BY_TYPE.tool),
};

/** Inline jsonb payload cap. Binary proof-of-work files are not stored. */
export const MAX_WORKSPACE_PROOF_OF_WORK_BYTES = 256 * 1024;

export function normalizeProofOfWorkType(value: unknown): WorkspaceProofOfWorkType | null {
  if (typeof value !== "string") return null;
  return TYPE_ALIASES[value.trim().toLowerCase()] || null;
}

export function isAllowedProofOfWorkMime(type: WorkspaceProofOfWorkType, mimeType: string): boolean {
  return MIME_BY_TYPE[type].has(mimeType.trim().toLowerCase());
}

export function resolvePowModelVersion(value: unknown): PowModelVersion | null {
  if (value == null || value === "") return POW_MODEL_VERSION;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return POW_MODEL_VERSION;
  return trimmed === POW_MODEL_VERSION ? POW_MODEL_VERSION : null;
}

export type ProofOfWorkSchemaCheck =
  | {
      ok: true;
      type: WorkspaceProofOfWorkType;
      mime_type: string;
      data: string;
      pow_model_version: PowModelVersion;
    }
  | {
      ok: false;
      code:
        | "unknown_type"
        | "unknown_model_version"
        | "missing_required_fields"
        | "mime_not_allowed"
        | "empty_data"
        | "too_large";
      message: string;
    };

/**
 * Sole write-time type / MIME / version gate for REST, MCP, and session capture.
 * Required wire fields: type, mime_type, data. Text and JSON only; 256 KB cap.
 */
export function checkProofOfWorkSchema(input: {
  type?: unknown;
  mime_type?: unknown;
  data?: unknown;
  pow_model_version?: unknown;
}): ProofOfWorkSchemaCheck {
  const pow_model_version = resolvePowModelVersion(input.pow_model_version);
  if (!pow_model_version) {
    return {
      ok: false,
      code: "unknown_model_version",
      message: `pow_model_version must be ${POW_MODEL_VERSION}`,
    };
  }

  const type = normalizeProofOfWorkType(input.type);
  if (!type) {
    return {
      ok: false,
      code: "unknown_type",
      message: `type must be one of: ${WORKSPACE_PROOF_OF_WORK_WIRE_TYPES.join(", ")}`,
    };
  }

  const mime_type = typeof input.mime_type === "string" ? input.mime_type.trim().toLowerCase() : "";
  const data = typeof input.data === "string" ? input.data : "";
  if (!mime_type || !data) {
    return {
      ok: false,
      code: "missing_required_fields",
      message: "mime_type and data (base64) are required",
    };
  }
  if (!isAllowedProofOfWorkMime(type, mime_type)) {
    return {
      ok: false,
      code: "mime_not_allowed",
      message: `mime_type ${mime_type} is not allowed for type ${type}`,
    };
  }

  const fileBytes = Buffer.from(data, "base64");
  if (!fileBytes.length) {
    return {
      ok: false,
      code: "empty_data",
      message: "data must be non-empty base64 content",
    };
  }
  if (fileBytes.length > MAX_WORKSPACE_PROOF_OF_WORK_BYTES) {
    return {
      ok: false,
      code: "too_large",
      message: "Proof-of-work payload exceeds 256 KB limit",
    };
  }

  return { ok: true, type, mime_type, data, pow_model_version };
}

export function defaultProofOfWorkFileName(_type: WorkspaceProofOfWorkType, provided?: string): string {
  if (provided?.trim()) return provided.trim();
  return "tool-usage.json";
}

/** Decode upload bytes into jsonb. Invalid JSON is stored as a string. Never throws. */
export function parseProofOfWorkPayload(mimeType: string, bytes: Buffer): Json {
  const text = bytes.toString("utf8");
  const mime = mimeType.trim().toLowerCase();
  if (!mime.includes("json")) return text;
  try {
    return JSON.parse(text) as Json;
  } catch {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1) {
      try {
        return lines.map((line) => JSON.parse(line) as Json);
      } catch {
        return text;
      }
    }
    return text;
  }
}

export interface WorkspaceProofOfWorkRow {
  id: string;
  workspace_id?: string | null;
  block_id?: string | null;
  session_id: string | null;
  proof_of_work_type: WorkspaceProofOfWorkType;
  pow_model_version: PowModelVersion;
  pow_catalog_version: PowCatalogVersion;
  file_name: string;
  mime_type: string;
  file_size: number | null;
  xai_file_id: string | null;
  payload?: Json | null;
  timestamp_ms: number;
  chunk_index: number;
  metadata: Record<string, unknown>;
  tool_name: string | null;
  tool_action: string | null;
  device_name: string | null;
  sample_count: number | null;
  created_at: string;
}

export function proofOfWorkQueryForAuth(auth: AuthContext) {
  return {
    guestUserId: auth.guest_user_id,
    restrictToGuest: !!auth.guest_user_id,
    restrictToUser: !auth.guest_user_id && !auth.is_org_admin,
    userId: auth.user_id,
  };
}

/** List/insert selects omit payload (large jsonb). Hydrate paths use WITH_PAYLOAD. */
export const PROOF_OF_WORK_SELECT =
  "id, session_id, proof_of_work_type, pow_model_version, pow_catalog_version, file_name, mime_type, file_size, xai_file_id, timestamp_ms, chunk_index, metadata, tool_name, tool_action, device_name, sample_count, created_at";

export const PROOF_OF_WORK_SELECT_WITH_PAYLOAD = `${PROOF_OF_WORK_SELECT}, payload`;

const PROOF_OF_WORK_SELECT_WITHOUT_CATALOG = PROOF_OF_WORK_SELECT.replace(
  "pow_model_version, pow_catalog_version, ",
  "pow_model_version, ",
);

export function isMissingPowCatalogColumnError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  const message = String(error.message || "");
  return error.code === "PGRST204" && message.includes("pow_catalog_version");
}

export async function insertWorkspaceProofOfWorkRow(
  supabase: import("@supabase/supabase-js").SupabaseClient,
  payload: Record<string, unknown>
): Promise<{ row: WorkspaceProofOfWorkRow | null; error: { message?: string } | null }> {
  const pow_model_version = resolvePowModelVersion(payload.pow_model_version);
  if (!pow_model_version) {
    return { row: null, error: { message: `pow_model_version must be ${POW_MODEL_VERSION}` } };
  }
  const stamped = { ...payload, pow_model_version, pow_catalog_version: POW_CATALOG_VERSION };

  const first = await supabase
    .from("proof_of_work")
    .insert(stamped)
    .select(PROOF_OF_WORK_SELECT)
    .single();

  if (!first.error && first.data) {
    return { row: first.data as WorkspaceProofOfWorkRow, error: null };
  }

  // Production may lag the upgrade that adds pow_catalog_version. Retry without
  // that field so evidence is still stored; stamp the catalog on the returned row.
  if (isMissingPowCatalogColumnError(first.error)) {
    const { pow_catalog_version: _catalog, ...withoutCatalog } = stamped;
    const second = await supabase
      .from("proof_of_work")
      .insert(withoutCatalog)
      .select(PROOF_OF_WORK_SELECT_WITHOUT_CATALOG)
      .single();
    if (second.error || !second.data) {
      return { row: null, error: second.error || { message: "Insert returned no row" } };
    }
    return {
      row: {
        ...(second.data as unknown as Omit<WorkspaceProofOfWorkRow, "pow_catalog_version">),
        pow_catalog_version: POW_CATALOG_VERSION,
      },
      error: null,
    };
  }

  return { row: null, error: first.error || { message: "Insert returned no row" } };
}

export async function queryWorkspaceProofOfWorkRows<T>(
  result: PromiseLike<{
    data: T[] | null;
    error: { code?: string; message?: string } | null;
  }>
): Promise<{ data: T[]; error: { message?: string } | null }> {
  const { data, error } = await result;
  if (error) {
    return { data: [], error };
  }
  return { data: data || [], error: null };
}

export async function countWorkspaceProofOfWorkForPlan(
  supabase: import("@supabase/supabase-js").SupabaseClient,
  sessionOrScopeId: string
): Promise<number> {
  const id = String(sessionOrScopeId || "").trim();
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return 0;
  }
  const { count, error } = await supabase
    .from("proof_of_work")
    .select("id", { count: "exact", head: true })
    .eq("session_id", id);

  if (error) return 0;
  return count ?? 0;
}
