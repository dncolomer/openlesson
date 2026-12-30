/**
 * Persist verification protocol embeddings with recoverable raw.
 * Completing those runs writes here.
 */

import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json, TableInsert } from "@/lib/supabase/database.types";
import {
  buildFlowEmbeddingRaw,
  isFlowEmbeddingVector,
  recoverFlowEmbeddingRaw,
  type FlowEmbeddingRaw,
  type FlowKind,
  type FlowPowRow,
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_MODEL_ID,
  FLOW_EMBEDDING_V1_MODEL_ID,
  isFlowEmbeddingPathModelId,
  type FlowEmbeddingPathModelId,
  parseFlowEmbeddingChannelVectors,
  type FlowEmbeddingChannelVectors,
} from "@/lib/flow-embedding";
import { requestFlowcfgEmbeddings } from "@/lib/flowcfg-embeddings-api";
import {
  enqueueAndRunV3EmbeddingJobs,
  rememberEmbeddingsProblemId,
  resetSessionV3EmbeddingJobs,
} from "@/lib/session-v3-embedding-jobs";
import { isPowCatalogRejectedError } from "@/lib/pow-catalog";
import { resolveEmbeddingsBearerForPersist } from "@/lib/embeddings/org-keys";
import { normalizeFlowLinkLabel } from "@/lib/protocols/flow-links";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import { normalizeStudyCode } from "@/lib/study-code";
import {
  activityRevisionFromStoredRaw,
  stampActivityRevisionOnRaw,
} from "@/lib/activity-editor/revision";
import { getVerificationFlowById } from "@/lib/protocols/verification-flow-repository";
import { mergeProblemPinJson, parseProblemVersion } from "@/lib/problems/session-pin";

const FLOW_EMBEDDING_GLOBAL = "__openlessonFlowEmbeddingStore";

export type StoredFlowEmbedding = {
  id: string;
  owner_user_id?: string;
  flow_kind: FlowKind;
  flow_id: string | null;
  run_id: string | null;
  identity: string | null;
  study_code?: string | null;
  source: string | null;
  link_label?: string | null;
  /** Model of `vector`: the default Path model when this row has a vector for it. */
  embedding_model_id: FlowEmbeddingPathModelId;
  dim: typeof FLOW_EMBEDDING_DIM;
  vector: number[];
  /** Every stored Path vector for this row, keyed by model id. */
  model_vectors?: FlowEmbeddingModelVectors;
  vector_path_text?: number[];
  channel_vectors: FlowEmbeddingChannelVectors;
  raw: FlowEmbeddingRaw;
  created_at: string;
};

export type FlowEmbeddingModelVectors = Partial<Record<FlowEmbeddingPathModelId, number[]>>;

export type PersistFlowEmbeddingInput = {
  ownerUserId?: string;
  flowKind: FlowKind | string;
  flowId?: string | null;
  runId?: string | null;
  identity?: string | null;
  studyCode?: string | null;
  source?: string | null;
  linkLabel?: string | null;
  model?: SessionBranchModel | null;
  /** Ignored. Catalog size is no longer part of the gen model. */
  catalogSize?: unknown;
  sequence?: readonly string[] | null;
  pow?: readonly FlowPowRow[] | null;
  audioEnforced?: boolean;
  raw?: unknown;
  id?: string;
  organizationId?: string | null;
  /** Host catalog problem id. Distance jobs store against this, never the local flow id. */
  embeddingsProblemId?: string | null;
  embeddingsProblemVersion?: number | null;
  /** Abort each embeddings host request after this many milliseconds. */
  embedTimeoutMs?: number;
};

type StoreGlobal = {
  memory: StoredFlowEmbedding[];
  backend: "unknown" | "supabase" | "memory";
};

function storeGlobal(): StoreGlobal {
  const scope = globalThis as typeof globalThis & {
    [FLOW_EMBEDDING_GLOBAL]?: StoreGlobal;
  };
  if (!scope[FLOW_EMBEDDING_GLOBAL]) {
    scope[FLOW_EMBEDDING_GLOBAL] = { memory: [], backend: "unknown" };
  }
  return scope[FLOW_EMBEDDING_GLOBAL];
}

export function resetFlowEmbeddingStore(backend: "unknown" | "memory" = "unknown"): void {
  const store = storeGlobal();
  store.memory = [];
  store.backend = backend;
  resetSessionV3EmbeddingJobs(backend === "memory" ? "memory" : "unknown");
}

const supabaseConfigured = isSupabaseAdminConfigured;

async function resolveBackend(): Promise<"supabase" | "memory"> {
  const store = storeGlobal();
  if (store.backend !== "unknown") return store.backend;
  if (!supabaseConfigured()) {
    store.backend = "memory";
    return store.backend;
  }
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("session_embeddings").select("id").limit(1);
    store.backend = error ? "memory" : "supabase";
  } catch {
    store.backend = "memory";
  }
  return store.backend;
}

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `fe_${Math.random().toString(36).slice(2, 12)}`;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function rowModelId(value: unknown): FlowEmbeddingPathModelId {
  const id = text(value);
  return isFlowEmbeddingPathModelId(id) ? id : FLOW_EMBEDDING_V1_MODEL_ID;
}

function finiteVector(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;
  const out = value.filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  return out.length === FLOW_EMBEDDING_DIM && out.length === value.length ? out : null;
}

/**
 * Adds extra per-model vectors and serves the default Path model's vector when the
 * row has one. Rows without it keep their own model id, so callers that compare in
 * the default model skip them instead of mixing spaces.
 */
export function withFlowEmbeddingModelVectors(
  row: StoredFlowEmbedding,
  extra?: FlowEmbeddingModelVectors | null,
): StoredFlowEmbedding {
  const own: FlowEmbeddingModelVectors = row.model_vectors ?? { [row.embedding_model_id]: row.vector };
  const model_vectors: FlowEmbeddingModelVectors = { ...(extra ?? {}), ...own };
  const preferred = model_vectors[FLOW_EMBEDDING_MODEL_ID];
  if (!preferred || row.embedding_model_id === FLOW_EMBEDDING_MODEL_ID) {
    return { ...row, model_vectors };
  }
  return {
    ...row,
    embedding_model_id: FLOW_EMBEDDING_MODEL_ID,
    vector: preferred,
    vector_path_text: preferred,
    channel_vectors: { ...row.channel_vectors, path: preferred },
    model_vectors,
  };
}

const SIDE_VECTOR_CHUNK = 200;

async function loadExtraModelVectors(
  ids: readonly string[],
): Promise<Map<string, FlowEmbeddingModelVectors>> {
  const out = new Map<string, FlowEmbeddingModelVectors>();
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return out;
  const supabase = createAdminClient();
  for (let i = 0; i < unique.length; i += SIDE_VECTOR_CHUNK) {
    const chunk = unique.slice(i, i + SIDE_VECTOR_CHUNK);
    const { data, error } = await supabase
      .from("session_embedding_vectors")
      .select("session_embedding_id, embedding_model_id, vector")
      .in("session_embedding_id", chunk);
    if (error) {
      // Table missing on an older database: serve the parent rows as they are.
      console.warn("[flow-embedding-store] session_embedding_vectors read failed:", error.message);
      return out;
    }
    for (const item of data || []) {
      const modelId = text(item.embedding_model_id);
      const vector = finiteVector(item.vector);
      if (!isFlowEmbeddingPathModelId(modelId) || !vector) continue;
      const key = String(item.session_embedding_id);
      out.set(key, { ...(out.get(key) ?? {}), [modelId]: vector });
    }
  }
  return out;
}

async function withStoredModelVectors(rows: StoredFlowEmbedding[]): Promise<StoredFlowEmbedding[]> {
  const extra = await loadExtraModelVectors(rows.map((row) => row.id));
  return rows.map((row) => withFlowEmbeddingModelVectors(row, extra.get(row.id)));
}

async function saveExtraModelVectors(
  sessionEmbeddingId: string,
  vectors: FlowEmbeddingModelVectors,
): Promise<void> {
  const rows = (Object.entries(vectors) as Array<[FlowEmbeddingPathModelId, number[] | undefined]>).flatMap(
    ([modelId, vector]) =>
      isFlowEmbeddingPathModelId(modelId) && vector
        ? [{
            session_embedding_id: sessionEmbeddingId,
            embedding_model_id: modelId,
            dim: FLOW_EMBEDDING_DIM,
            vector: vector as unknown as Json,
          }]
        : [],
  );
  if (!rows.length) return;
  const { error } = await createAdminClient()
    .from("session_embedding_vectors")
    .upsert(rows, { onConflict: "session_embedding_id,embedding_model_id" });
  if (error) console.warn("[flow-embedding-store] session_embedding_vectors write failed:", error.message);
}

function withStoredActivityRevision(
  recovered: FlowEmbeddingRaw,
  original: unknown,
): FlowEmbeddingRaw {
  return stampActivityRevisionOnRaw(
    recovered,
    activityRevisionFromStoredRaw(original),
  ) as FlowEmbeddingRaw;
}

function mapRow(row: Record<string, unknown>): StoredFlowEmbedding | null {
  const raw = recoverFlowEmbeddingRaw(row.raw);
  if (!raw) return null;
  const storedChannels = parseFlowEmbeddingChannelVectors(row.channel_vectors);
  const vector = Array.isArray(row.vector)
    ? row.vector.filter((value): value is number => typeof value === "number" && Number.isFinite(value))
    : [];
  const path = vector.length === FLOW_EMBEDDING_DIM ? vector : storedChannels?.path;
  if (!path || path.length !== FLOW_EMBEDDING_DIM) return null;
  const channel_vectors = storedChannels ?? { path };
  const kind = raw.flowKind;
  return {
    id: String(row.id),
    owner_user_id: row.owner_user_id ? String(row.owner_user_id) : "",
    flow_kind: kind,
    flow_id: row.flow_id ? String(row.flow_id) : null,
    run_id: row.run_id ? String(row.run_id) : null,
    identity: row.identity ? String(row.identity) : null,
    study_code: normalizeStudyCode(row.study_code) || null,
    source: row.source ? String(row.source) : null,
    link_label: normalizeFlowLinkLabel(row.link_label ?? row.linkLabel),
    embedding_model_id: rowModelId(row.embedding_model_id),
    dim: FLOW_EMBEDDING_DIM,
    vector: channel_vectors.path,
    vector_path_text: channel_vectors.path,
    channel_vectors,
    raw: withStoredActivityRevision(raw, row.raw),
    created_at: String(row.created_at || new Date().toISOString()),
  };
}

export function presentFlowEmbedding(row: StoredFlowEmbedding): StoredFlowEmbedding | null {
  const recovered = recoverFlowEmbeddingRaw(row.raw);
  const storedChannels = parseFlowEmbeddingChannelVectors(row.channel_vectors);
  if (storedChannels) {
    return {
      ...row,
      embedding_model_id: rowModelId(row.embedding_model_id),
      dim: FLOW_EMBEDDING_DIM,
      vector: storedChannels.path,
      vector_path_text: storedChannels.path,
      channel_vectors: storedChannels,
      raw: recovered ? withStoredActivityRevision(recovered, row.raw) : row.raw,
    };
  }
  if (!isFlowEmbeddingVector(row.vector)) {
    return null;
  }
  const path = row.vector;
  const channel_vectors = { ...(row.channel_vectors ?? {}), path };
  return {
    ...row,
    embedding_model_id: rowModelId(row.embedding_model_id),
    dim: FLOW_EMBEDDING_DIM,
    vector: path,
    vector_path_text: path,
    channel_vectors,
    raw: recovered ?? row.raw,
  };
}

export async function persistCompletedFlowEmbedding(
  input: PersistFlowEmbeddingInput,
): Promise<StoredFlowEmbedding> {
  const ownerUserId = text(input.ownerUserId);
  if (!ownerUserId) throw new Error("owner_user_id is required");
  const recovered = recoverFlowEmbeddingRaw(input.raw);
  const raw = recovered
    ? recovered
    : buildFlowEmbeddingRaw({
        flowKind: input.flowKind,
        model: input.model,
        sequence: input.sequence,
        pow: input.pow,
        audioEnforced: input.audioEnforced,
      });
  const orgKey = await resolveEmbeddingsBearerForPersist({
    organizationId: input.organizationId,
    flowId: input.flowId,
    ownerUserId: ownerUserId,
  });
  // The parent row keeps the hand-coded Path vector; the default model's vector is
  // stored beside it. A failed default encode leaves the row out of default-model
  // comparisons instead of failing the run.
  const embedTimeoutMs = input.embedTimeoutMs;
  const problemId = text(input.embeddingsProblemId);
  const version =
    input.embeddingsProblemVersion != null && Number.isInteger(input.embeddingsProblemVersion)
      ? input.embeddingsProblemVersion
      : null;
  const [encoded, preferred] = await Promise.all([
    requestFlowcfgEmbeddings(raw, {
      apiKey: orgKey,
      model: FLOW_EMBEDDING_V1_MODEL_ID,
      timeoutMs: embedTimeoutMs,
      problem_id: problemId || undefined,
      version,
    }),
    requestFlowcfgEmbeddings(raw, {
      apiKey: orgKey,
      timeoutMs: embedTimeoutMs,
      problem_id: problemId || undefined,
      version,
    }).catch((error) => {
      if (isPowCatalogRejectedError(error)) throw error;
      console.warn(
        "[flow-embedding-store] default Path model encode failed:",
        error instanceof Error ? error.message : error,
      );
      return null;
    }),
  ]);
  const extra: FlowEmbeddingModelVectors = preferred ? { [preferred.model]: preferred.embedding } : {};
  const flowId = text(input.flowId);
  const flow = flowId ? await getVerificationFlowById(flowId) : null;
  const stampedRaw = mergeProblemPinJson(
    stampActivityRevisionOnRaw(raw, flow?.contentRevision ?? 1),
    {
      embeddingsProblemId: problemId || text(flow?.embeddingsProblemId),
      embeddingsProblemVersion:
        version ?? parseProblemVersion(flow?.embeddingsProblemVersion),
    },
  ) as FlowEmbeddingRaw;
  const stored: StoredFlowEmbedding = {
    id: text(input.id) || makeId(),
    owner_user_id: ownerUserId,
    flow_kind: raw.flowKind,
    flow_id: text(input.flowId) || null,
    run_id: text(input.runId) || null,
    identity: text(input.identity) || null,
    study_code: normalizeStudyCode(input.studyCode) || null,
    source: text(input.source) || null,
    link_label: normalizeFlowLinkLabel(input.linkLabel),
    embedding_model_id: encoded.model,
    dim: FLOW_EMBEDDING_DIM,
    vector: encoded.embedding,
    vector_path_text: encoded.embedding,
    channel_vectors: encoded.channel_vectors,
    raw: stampedRaw,
    created_at: new Date().toISOString(),
    model_vectors: { ...extra, [encoded.model]: encoded.embedding },
  };
  const written = await writeFlowEmbeddingRow(stored);
  if ((await resolveBackend()) === "supabase") await saveExtraModelVectors(written.id, extra);
  const embeddingsProblemId = text(input.embeddingsProblemId);
  if (embeddingsProblemId && written.flow_id) {
    rememberEmbeddingsProblemId(written.flow_id, embeddingsProblemId);
  }
  try {
    await enqueueAndRunV3EmbeddingJobs({
      stored: written,
      apiKey: orgKey,
      timeoutMs: embedTimeoutMs,
    });
  } catch (error) {
    console.warn(
      "[flow-embedding-store] v3 embedding jobs failed:",
      error instanceof Error ? error.message : error,
    );
  }
  return withFlowEmbeddingModelVectors(written, extra);
}

async function writeFlowEmbeddingRow(stored: StoredFlowEmbedding): Promise<StoredFlowEmbedding> {
  if ((await resolveBackend()) === "memory") {
    storeGlobal().memory = [
      stored,
      ...storeGlobal().memory.filter((row) => {
        if (row.id === stored.id) return false;
        if (
          stored.owner_user_id &&
          stored.run_id &&
          row.owner_user_id === stored.owner_user_id &&
          row.run_id === stored.run_id
        ) {
          return false;
        }
        return true;
      }),
    ];
    return stored;
  }
  const supabase = createAdminClient();
  const row: TableInsert<"session_embeddings"> = {
    id: stored.id,
    owner_user_id: stored.owner_user_id || null,
    flow_kind: stored.flow_kind,
    flow_id: stored.flow_id,
    run_id: stored.run_id,
    identity: stored.identity,
    study_code: stored.study_code || null,
    source: stored.source,
    link_label: stored.link_label,
    embedding_model_id: stored.embedding_model_id,
    dim: stored.dim,
    vector: stored.vector as unknown as Json,
    channel_vectors: stored.channel_vectors as unknown as Json,
    raw: stored.raw as unknown as Json,
    created_at: stored.created_at,
  };
  const { error } = await supabase.from("session_embeddings").insert(row);
  if (error) {
    const code = "code" in error ? String((error as { code?: unknown }).code || "") : "";
    if (
      (code === "23505" || String(error.message).includes("idx_session_embeddings_owner_run_uidx")) &&
      stored.owner_user_id &&
      stored.run_id
    ) {
      const patch = {
        owner_user_id: row.owner_user_id,
        flow_kind: row.flow_kind,
        flow_id: row.flow_id,
        run_id: row.run_id,
        identity: row.identity,
        study_code: row.study_code,
        source: row.source,
        link_label: row.link_label,
        embedding_model_id: row.embedding_model_id,
        dim: row.dim,
        vector: row.vector,
        channel_vectors: row.channel_vectors,
        raw: row.raw,
      };
      const { data: updated, error: updateError } = await supabase
        .from("session_embeddings")
        .update(patch)
        .eq("owner_user_id", stored.owner_user_id)
        .eq("run_id", stored.run_id)
        .select("*")
        .maybeSingle();
      if (!updateError && updated) {
        const mapped = mapRow(updated as Record<string, unknown>);
        const presented = mapped ? presentFlowEmbedding(mapped) : null;
        if (presented) return presented;
      }
      const { data: existing } = await supabase
        .from("session_embeddings")
        .select("*")
        .eq("owner_user_id", stored.owner_user_id)
        .eq("run_id", stored.run_id)
        .maybeSingle();
      const mapped = existing ? mapRow(existing as Record<string, unknown>) : null;
      if (mapped) {
        const presented = presentFlowEmbedding(mapped);
        if (presented) return presented;
      }
      return stored;
    }
    const retry: TableInsert<"session_embeddings"> = { ...row };
    const message = String(error.message);
    let dropped = false;
    if (message.includes("owner_user_id") && "owner_user_id" in retry) {
      delete retry.owner_user_id;
      dropped = true;
    }
    if (message.includes("channel_vectors") && "channel_vectors" in retry) {
      delete retry.channel_vectors;
      dropped = true;
    }
    if (message.includes("link_label") && "link_label" in retry) {
      delete retry.link_label;
      dropped = true;
    }
    if (message.includes("study_code") && "study_code" in retry) {
      delete retry.study_code;
      dropped = true;
    }
    if (dropped) {
      const second = await supabase.from("session_embeddings").insert(retry);
      if (second.error) throw new Error(second.error.message);
      return stored;
    }
    throw new Error(error.message);
  }
  return stored;
}

export async function listFlowEmbeddingsForOwner(input: {
  ownerUserId: string;
  flowKind?: FlowKind | string | null;
  flowId?: string | null;
}): Promise<StoredFlowEmbedding[]> {
  const ownerUserId = text(input.ownerUserId);
  if (!ownerUserId) return [];
  const flowKind = text(input.flowKind);
  const flowId = text(input.flowId);
  if ((await resolveBackend()) === "memory") {
    return storeGlobal()
      .memory.filter((row) => {
        if (text(row.owner_user_id) !== ownerUserId) return false;
        if (flowKind && row.flow_kind !== flowKind) return false;
        if (flowId && row.flow_id !== flowId) return false;
        return true;
      })
      .map(presentFlowEmbedding)
      .filter((row): row is StoredFlowEmbedding => row !== null)
      .map((row) => withFlowEmbeddingModelVectors(row));
  }
  const supabase = createAdminClient();
  let query = supabase
    .from("session_embeddings")
    .select("*")
    .eq("owner_user_id", ownerUserId)
    .order("created_at", { ascending: false });
  if (flowKind) query = query.eq("flow_kind", flowKind);
  if (flowId) query = query.eq("flow_id", flowId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data || [])
    .map((row) => mapRow(row as Record<string, unknown>))
    .filter((row): row is StoredFlowEmbedding => !!row)
    .map(presentFlowEmbedding)
    .filter((row): row is StoredFlowEmbedding => row !== null);
  return withStoredModelVectors(rows);
}

export async function getFlowEmbedding(input: {
  embeddingId: string;
}): Promise<StoredFlowEmbedding | null> {
  const embeddingId = text(input.embeddingId);
  if (!embeddingId) return null;
  if ((await resolveBackend()) === "memory") {
    const row = storeGlobal().memory.find(
      (item) => item.id === embeddingId,
    );
    const presented = row ? presentFlowEmbedding(row) : null;
    return presented ? withFlowEmbeddingModelVectors(presented) : null;
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("session_embeddings")
    .select("*")
    .eq("id", embeddingId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const mapped = mapRow(data as Record<string, unknown>);
  const presented = mapped ? presentFlowEmbedding(mapped) : null;
  if (!presented) return null;
  const [withVectors] = await withStoredModelVectors([presented]);
  return withVectors ?? null;
}

export async function deleteFlowEmbeddings(input: {
  ownerUserId: string;
  ids: readonly string[];
}): Promise<number> {
  const ownerUserId = text(input.ownerUserId);
  const ids = [...new Set(input.ids.map((id) => text(id)).filter(Boolean))];
  if (!ownerUserId || !ids.length) return 0;
  const allow = new Set(ids);
  if ((await resolveBackend()) === "memory") {
    const store = storeGlobal();
    const before = store.memory.length;
    store.memory = store.memory.filter((row) => {
      if (text(row.owner_user_id) !== ownerUserId) return true;
      return !allow.has(row.id);
    });
    return before - store.memory.length;
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("session_embeddings")
    .delete()
    .eq("owner_user_id", ownerUserId)
    .in("id", ids)
    .select("id");
  if (error) throw new Error(error.message);
  return (data || []).length;
}
