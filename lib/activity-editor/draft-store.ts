import { createPrivateToken, hashPrivateToken } from "@/lib/private-token";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { ACTIVITY_EDITOR_DRAFTS_TABLE } from "@/lib/core-tables";
import {
  ACTIVITY_EDITOR_DRAFT_TTL_MS,
  emptyActivityEditorDraft,
  mergeActivityEditorDraft,
  parseActivityEditorDraftPayload,
  type ActivityEditorDraftPayload,
  type ActivityEditorDraftRecord,
} from "@/lib/activity-editor/draft";

const STORE = "__usActivityEditorDraftStore";

type MemoryRow = ActivityEditorDraftRecord & { tokenHash: string };

type StoreGlobal = {
  memory: MemoryRow[];
  backend: "unknown" | "supabase" | "memory";
};

function storeGlobal(): StoreGlobal {
  const scope = globalThis as typeof globalThis & { [STORE]?: StoreGlobal };
  if (!scope[STORE]) scope[STORE] = { memory: [], backend: "unknown" };
  return scope[STORE];
}

export function resetActivityEditorDraftStore(
  backend: "unknown" | "memory" = "unknown",
): void {
  const store = storeGlobal();
  store.memory = [];
  store.backend = backend;
}

async function resolveBackend(): Promise<"supabase" | "memory"> {
  const store = storeGlobal();
  if (store.backend !== "unknown") return store.backend;
  if (!isSupabaseAdminConfigured()) {
    store.backend = "memory";
    return store.backend;
  }
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from(ACTIVITY_EDITOR_DRAFTS_TABLE).select("id").limit(1);
    store.backend = error ? "memory" : "supabase";
  } catch {
    store.backend = "memory";
  }
  return store.backend;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function mapRow(row: Record<string, unknown>): ActivityEditorDraftRecord | null {
  const id = text(row.id);
  const expiresAt = text(row.expires_at ?? row.expiresAt);
  if (!id || !expiresAt) return null;
  return {
    id,
    payload: parseActivityEditorDraftPayload(row.payload),
    organizationId: text(row.organization_id ?? row.organizationId) || null,
    expiresAt,
    createdAt: text(row.created_at ?? row.createdAt) || new Date().toISOString(),
    updatedAt: text(row.updated_at ?? row.updatedAt) || new Date().toISOString(),
  };
}

function isFresh(row: ActivityEditorDraftRecord, now = Date.now()): boolean {
  const expires = Date.parse(row.expiresAt);
  return Number.isFinite(expires) && expires > now;
}

function newId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `draft_${Math.random().toString(36).slice(2, 12)}`;
}

export async function createActivityEditorDraft(input: {
  payload?: Partial<ActivityEditorDraftPayload>;
  organizationId?: string | null;
  now?: number;
  ttlMs?: number;
}): Promise<{ token: string; record: ActivityEditorDraftRecord }> {
  const now = input.now ?? Date.now();
  const ttlMs = input.ttlMs ?? ACTIVITY_EDITOR_DRAFT_TTL_MS;
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + ttlMs).toISOString();
  const payload = emptyActivityEditorDraft(input.payload);
  const organizationId = text(input.organizationId || payload.organizationId) || null;
  if (organizationId) payload.organizationId = organizationId;
  const record: ActivityEditorDraftRecord = {
    id: newId(),
    payload,
    organizationId,
    expiresAt,
    createdAt,
    updatedAt: createdAt,
  };
  const token = createPrivateToken();
  const tokenHash = hashPrivateToken(token);
  if ((await resolveBackend()) === "memory") {
    storeGlobal().memory = [...storeGlobal().memory, { ...record, tokenHash }];
    return { token, record };
  }
  const supabase = createAdminClient();
  const { error } = await supabase.from(ACTIVITY_EDITOR_DRAFTS_TABLE).insert({
    id: record.id,
    token_hash: tokenHash,
    payload: record.payload as unknown as Json,
    organization_id: record.organizationId,
    expires_at: record.expiresAt,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
  });
  if (error) {
    storeGlobal().backend = "memory";
    storeGlobal().memory = [...storeGlobal().memory, { ...record, tokenHash }];
    return { token, record };
  }
  return { token, record };
}

export async function getActivityEditorDraftByRaw(
  token: string,
  now = Date.now(),
): Promise<ActivityEditorDraftRecord | null> {
  const raw = text(token);
  if (!raw) return null;
  const tokenHash = hashPrivateToken(raw);
  if ((await resolveBackend()) === "memory") {
    const row = storeGlobal().memory.find((item) => item.tokenHash === tokenHash) ?? null;
    if (!row || !isFresh(row, now)) return null;
    return row;
  }
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from(ACTIVITY_EDITOR_DRAFTS_TABLE)
      .select("*")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (error || !data) return null;
    const mapped = mapRow(data as Record<string, unknown>);
    if (!mapped || !isFresh(mapped, now)) return null;
    return mapped;
  } catch {
    return null;
  }
}

const DRAFT_WRITE_ATTEMPTS = 8;

function writeMemoryIfRevisionMatches(
  tokenHash: string,
  expectedRevision: number,
  next: ActivityEditorDraftRecord,
): "ok" | "conflict" | "missing" {
  const store = storeGlobal();
  const index = store.memory.findIndex((row) => row.tokenHash === tokenHash);
  if (index < 0) return "missing";
  if (store.memory[index].payload.revision !== expectedRevision) return "conflict";
  store.memory[index] = { ...next, tokenHash };
  return "ok";
}

export async function updateActivityEditorDraft(input: {
  token: string;
  patch: unknown;
  now?: number;
}): Promise<ActivityEditorDraftRecord | null> {
  const tokenHash = hashPrivateToken(text(input.token));
  for (let attempt = 0; attempt < DRAFT_WRITE_ATTEMPTS; attempt += 1) {
    const now = (input.now ?? Date.now()) + attempt;
    const current = await getActivityEditorDraftByRaw(input.token, now);
    if (!current) return null;
    const payload = mergeActivityEditorDraft(current.payload, input.patch);
    const updatedAt = new Date(now).toISOString();
    const next: ActivityEditorDraftRecord = { ...current, payload, updatedAt };
    const expectedRevision = current.payload.revision;
    if ((await resolveBackend()) === "memory") {
      const written = writeMemoryIfRevisionMatches(tokenHash, expectedRevision, next);
      if (written === "ok") return next;
      if (written === "missing") return null;
      continue;
    }
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from(ACTIVITY_EDITOR_DRAFTS_TABLE)
        .update({ payload: next.payload as unknown as Json, updated_at: updatedAt })
        .eq("token_hash", tokenHash)
        .contains("payload", { revision: expectedRevision })
        .select("id")
        .maybeSingle();
      if (error) return null;
      if (data) return next;
    } catch {
      return null;
    }
  }
  return null;
}
