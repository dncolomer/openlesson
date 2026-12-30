/**
 * Two v3 embedding jobs per session (Skills and AI use). Stores host
 * embeddings, reference distances, and tree mismatch. The app never
 * computes those values.
 */

import {
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_V3_MODEL_IDS,
  isFlowEmbeddingV3ModelId,
  type FlowEmbeddingRaw,
  type FlowEmbeddingV3ModelId,
} from "@/lib/flow-embedding";
import {
  flowcfgEmbedRawBody,
  getFlowcfgCatalogProblem,
  postFlowcfgProblemDistance,
  requestV3FlowcfgEmbedding,
} from "@/lib/flowcfg-embeddings-api";
import {
  distanceUncertaintyTreeSection,
  returnedReferenceEmbeddings,
} from "@/lib/flowcfg-embeddings-distance";
import { POW_CATALOG_REVISION, POW_CATALOG_VERSION } from "@/lib/pow-catalog";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json, TableInsert } from "@/lib/supabase/database.types";

type JobSession = {
  id: string;
  owner_user_id?: string;
  flow_id: string | null;
  run_id: string | null;
  raw: FlowEmbeddingRaw;
};

export const SESSION_V3_EMBEDDING_JOB_MODELS = FLOW_EMBEDDING_V3_MODEL_IDS;
export const SESSION_V3_EMBEDDING_JOB_DRAIN_CAP = 10;

export type SessionV3EmbeddingJobStatus = "queued" | "running" | "done" | "failed";
export type SessionV3DistanceStatus = "stored" | "unavailable" | "skipped" | "error";

export type SessionV3EmbeddingJobRow = {
  id: string;
  owner_user_id: string | null;
  session_embedding_id: string;
  flow_id: string | null;
  run_id: string | null;
  region_id: string | null;
  embedding_model_id: FlowEmbeddingV3ModelId;
  status: SessionV3EmbeddingJobStatus;
  catalog_problem_id: string | null;
  flow_snapshot: Record<string, unknown> | null;
  region_snapshot: Record<string, unknown> | null;
  session_raw: FlowEmbeddingRaw;
  problem_snapshot: Record<string, unknown> | null;
  uncertainty_tree: Record<string, unknown> | null;
  reference_embeddings_sent: Record<string, unknown> | null;
  reference_embeddings_returned: unknown;
  embed_request: Record<string, unknown> | null;
  embed_response: Record<string, unknown> | null;
  distance_request: Record<string, unknown> | null;
  distance_response: Record<string, unknown> | null;
  distance_status: SessionV3DistanceStatus | null;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type SessionV3ModelEmbeddingRow = {
  id: string;
  job_id: string;
  session_embedding_id: string;
  embedding_model_id: FlowEmbeddingV3ModelId;
  model_version: string | null;
  dim: number;
  vector: number[];
  taxonomies: unknown;
  host_response: Record<string, unknown>;
  created_at: string;
};

export type SessionV3ReferenceDistanceRow = {
  id: string;
  job_id: string;
  session_embedding_id: string;
  embedding_model_id: FlowEmbeddingV3ModelId;
  catalog_problem_id: string;
  result: Record<string, unknown>;
  created_at: string;
};

type JobsGlobal = {
  jobs: SessionV3EmbeddingJobRow[];
  embeddings: SessionV3ModelEmbeddingRow[];
  distances: SessionV3ReferenceDistanceRow[];
  backend: "unknown" | "supabase" | "memory";
  embeddingsProblemIds: Record<string, string>;
};

const JOBS_GLOBAL = "__unsysSessionV3EmbeddingJobs";

function jobsGlobal(): JobsGlobal {
  const scope = globalThis as typeof globalThis & { [JOBS_GLOBAL]?: JobsGlobal };
  if (!scope[JOBS_GLOBAL]) {
    scope[JOBS_GLOBAL] = {
      jobs: [],
      embeddings: [],
      distances: [],
      backend: "unknown",
      embeddingsProblemIds: {},
    };
  }
  if (!scope[JOBS_GLOBAL].embeddingsProblemIds) {
    scope[JOBS_GLOBAL].embeddingsProblemIds = {};
  }
  return scope[JOBS_GLOBAL];
}

export function resetSessionV3EmbeddingJobs(backend: "unknown" | "memory" = "unknown"): void {
  const store = jobsGlobal();
  store.jobs = [];
  store.embeddings = [];
  store.distances = [];
  store.embeddingsProblemIds = {};
  store.backend = backend;
}

/** Test/memory helper: host catalog id for a flow, never the local flow row id. */
export function rememberEmbeddingsProblemId(flowId: string, problemId: string): void {
  const flow = text(flowId);
  const problem = text(problemId);
  if (!flow || !problem) return;
  jobsGlobal().embeddingsProblemIds[flow] = problem;
}

function rememberedEmbeddingsProblemId(flowId: string | null): string | null {
  const flow = text(flowId);
  if (!flow) return null;
  return text(jobsGlobal().embeddingsProblemIds[flow]) || null;
}

const supabaseConfigured = isSupabaseAdminConfigured;

async function resolveBackend(): Promise<"supabase" | "memory"> {
  const store = jobsGlobal();
  if (store.backend !== "unknown") return store.backend;
  if (!supabaseConfigured()) {
    store.backend = "memory";
    return store.backend;
  }
  try {
    const { error } = await createAdminClient().from("session_embedding_jobs").select("id").limit(1);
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
  return `sej_${Math.random().toString(36).slice(2, 12)}`;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function nowIso(): string {
  return new Date().toISOString();
}

function asJson(value: unknown): Json {
  return value as Json;
}

async function loadFlowAndRegion(flowId: string | null, sessionId?: string | null): Promise<{
  catalogProblemId: string | null;
  catalogProblemVersion: number | null;
  flowSnapshot: Record<string, unknown> | null;
  regionSnapshot: Record<string, unknown> | null;
  regionId: string | null;
  organizationId: string | null;
}> {
  const id = text(flowId);
  const empty = {
    catalogProblemId: rememberedEmbeddingsProblemId(id),
    catalogProblemVersion: null as number | null,
    flowSnapshot: null as Record<string, unknown> | null,
    regionSnapshot: null as Record<string, unknown> | null,
    regionId: null as string | null,
    organizationId: null as string | null,
  };
  if (!id || !supabaseConfigured()) {
    return empty;
  }
  const supabase = createAdminClient();
  const { data: flow } = await supabase
    .from("verify_flows")
    .select(
      "id, name, topic, owner_user_id, organization_id, embeddings_problem_id, embeddings_problem_version",
    )
    .eq("id", id)
    .maybeSingle();
  const flowRow = (flow ?? null) as Record<string, unknown> | null;
  let catalogProblemId =
    text(flowRow?.embeddings_problem_id) || rememberedEmbeddingsProblemId(id);
  let catalogProblemVersion = Number.isInteger(Number(flowRow?.embeddings_problem_version))
    ? Number(flowRow?.embeddings_problem_version)
    : null;
  const runId = text(sessionId);
  if (runId) {
    const { data: session } = await supabase
      .from("sessions")
      .select("embeddings_problem_id, embeddings_problem_version, metadata, result, guest_link")
      .eq("id", runId)
      .maybeSingle();
    const sessionRow = (session ?? null) as Record<string, unknown> | null;
    const pinnedId = text(sessionRow?.embeddings_problem_id);
    const pinnedVersion = Number(sessionRow?.embeddings_problem_version);
    if (pinnedId) catalogProblemId = pinnedId;
    if (Number.isInteger(pinnedVersion) && pinnedVersion > 0) catalogProblemVersion = pinnedVersion;
  }
  const { data: regions } = await supabase
    .from("knowledge_regions")
    .select("id, name, description, verify_flow_id, embedding_model_id, organization_id, subject_count")
    .eq("verify_flow_id", id)
    .order("created_at", { ascending: true })
    .limit(1);
  const regionRow = (regions?.[0] ?? null) as Record<string, unknown> | null;
  return {
    catalogProblemId,
    catalogProblemVersion,
    flowSnapshot: flowRow,
    regionSnapshot: regionRow,
    regionId: text(regionRow?.id) || null,
    organizationId: text(flowRow?.organization_id) || null,
  };
}

function queuedJob(input: {
  stored: JobSession;
  model: FlowEmbeddingV3ModelId;
  snapshots: Awaited<ReturnType<typeof loadFlowAndRegion>>;
}): SessionV3EmbeddingJobRow {
  const now = nowIso();
  return {
    id: makeId(),
    owner_user_id: text(input.stored.owner_user_id) || null,
    session_embedding_id: input.stored.id,
    flow_id: text(input.stored.flow_id) || null,
    run_id: text(input.stored.run_id) || null,
    region_id: input.snapshots.regionId,
    embedding_model_id: input.model,
    status: "queued",
    catalog_problem_id: input.snapshots.catalogProblemId,
    flow_snapshot: input.snapshots.flowSnapshot,
    region_snapshot: input.snapshots.regionSnapshot,
    session_raw: input.stored.raw,
    problem_snapshot: null,
    uncertainty_tree: {
      session: input.stored.raw.genModel,
      returned: null,
    },
    reference_embeddings_sent: {
      catalog_problem_id: input.snapshots.catalogProblemId,
      version: input.snapshots.catalogProblemVersion,
      session_raw: flowcfgEmbedRawBody(input.stored.raw),
    },
    reference_embeddings_returned: null,
    embed_request: null,
    embed_response: null,
    distance_request: null,
    distance_response: null,
    distance_status: null,
    error: null,
    created_at: now,
    updated_at: now,
  };
}

async function writeJob(job: SessionV3EmbeddingJobRow): Promise<SessionV3EmbeddingJobRow> {
  job.updated_at = nowIso();
  if ((await resolveBackend()) === "memory") {
    const store = jobsGlobal();
    store.jobs = [
      job,
      ...store.jobs.filter(
        (row) =>
          row.id !== job.id &&
          !(
            row.session_embedding_id === job.session_embedding_id &&
            row.embedding_model_id === job.embedding_model_id
          ),
      ),
    ];
    return job;
  }
  const row: TableInsert<"session_embedding_jobs"> = {
    id: job.id,
    owner_user_id: job.owner_user_id,
    session_embedding_id: job.session_embedding_id,
    flow_id: job.flow_id,
    run_id: job.run_id,
    region_id: job.region_id,
    embedding_model_id: job.embedding_model_id,
    status: job.status,
    catalog_problem_id: job.catalog_problem_id,
    flow_snapshot: asJson(job.flow_snapshot),
    region_snapshot: asJson(job.region_snapshot),
    session_raw: asJson(job.session_raw),
    problem_snapshot: asJson(job.problem_snapshot),
    uncertainty_tree: asJson(job.uncertainty_tree),
    reference_embeddings_sent: asJson(job.reference_embeddings_sent),
    reference_embeddings_returned: asJson(job.reference_embeddings_returned),
    embed_request: asJson(job.embed_request),
    embed_response: asJson(job.embed_response),
    distance_request: asJson(job.distance_request),
    distance_response: asJson(job.distance_response),
    distance_status: job.distance_status,
    error: job.error,
    created_at: job.created_at,
    updated_at: job.updated_at,
  };
  const { error } = await createAdminClient()
    .from("session_embedding_jobs")
    .upsert(row, { onConflict: "session_embedding_id,embedding_model_id" });
  if (error) throw new Error(error.message);
  return job;
}

async function writeModelEmbedding(row: SessionV3ModelEmbeddingRow): Promise<void> {
  if ((await resolveBackend()) === "memory") {
    const store = jobsGlobal();
    store.embeddings = [
      row,
      ...store.embeddings.filter(
        (item) =>
          !(
            item.session_embedding_id === row.session_embedding_id &&
            item.embedding_model_id === row.embedding_model_id
          ),
      ),
    ];
    return;
  }
  const insert: TableInsert<"session_model_embeddings"> = {
    id: row.id,
    job_id: row.job_id,
    session_embedding_id: row.session_embedding_id,
    embedding_model_id: row.embedding_model_id,
    model_version: row.model_version,
    dim: row.dim,
    vector: row.vector as unknown as Json,
    taxonomies: asJson(row.taxonomies),
    host_response: asJson(row.host_response),
    created_at: row.created_at,
  };
  const { error } = await createAdminClient()
    .from("session_model_embeddings")
    .upsert(insert, { onConflict: "session_embedding_id,embedding_model_id" });
  if (error) console.warn("[session-v3-embedding-jobs] model embedding write failed:", error.message);
}

async function writeDistance(row: SessionV3ReferenceDistanceRow): Promise<void> {
  if ((await resolveBackend()) === "memory") {
    const store = jobsGlobal();
    store.distances = [row, ...store.distances.filter((item) => item.job_id !== row.job_id)];
    return;
  }
  const insert: TableInsert<"session_reference_distances"> = {
    id: row.id,
    job_id: row.job_id,
    session_embedding_id: row.session_embedding_id,
    embedding_model_id: row.embedding_model_id,
    catalog_problem_id: row.catalog_problem_id,
    result: asJson(row.result),
    created_at: row.created_at,
  };
  const { error } = await createAdminClient().from("session_reference_distances").insert(insert);
  if (error) console.warn("[session-v3-embedding-jobs] distance write failed:", error.message);
}

export function listMemorySessionV3EmbeddingJobs(): SessionV3EmbeddingJobRow[] {
  return [...jobsGlobal().jobs];
}

export function listMemorySessionV3ModelEmbeddings(): SessionV3ModelEmbeddingRow[] {
  return [...jobsGlobal().embeddings];
}

export function listMemorySessionV3Distances(): SessionV3ReferenceDistanceRow[] {
  return [...jobsGlobal().distances];
}

const READ_CHUNK = 200;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function mapDistance(row: Record<string, unknown>): SessionV3ReferenceDistanceRow | null {
  const model = text(row.embedding_model_id);
  const result = asRecord(row.result);
  const sessionId = text(row.session_embedding_id);
  if (!isFlowEmbeddingV3ModelId(model) || !result || !sessionId) return null;
  return {
    id: String(row.id || ""),
    job_id: String(row.job_id || ""),
    session_embedding_id: sessionId,
    embedding_model_id: model,
    catalog_problem_id: text(row.catalog_problem_id),
    result,
    created_at: String(row.created_at || nowIso()),
  };
}

function mapModelEmbedding(row: Record<string, unknown>): SessionV3ModelEmbeddingRow | null {
  const model = text(row.embedding_model_id);
  const sessionId = text(row.session_embedding_id);
  if (!isFlowEmbeddingV3ModelId(model) || !sessionId) return null;
  const host = asRecord(row.host_response) ?? {};
  return {
    id: String(row.id || ""),
    job_id: String(row.job_id || ""),
    session_embedding_id: sessionId,
    embedding_model_id: model,
    model_version: text(row.model_version) || null,
    dim: typeof row.dim === "number" && Number.isFinite(row.dim) ? row.dim : 0,
    vector: Array.isArray(row.vector)
      ? row.vector.filter((n): n is number => typeof n === "number" && Number.isFinite(n))
      : [],
    taxonomies: row.taxonomies ?? null,
    host_response: host,
    created_at: String(row.created_at || nowIso()),
  };
}

/**
 * Stored copies for product readings. Missing tables stay empty (Not yet).
 * Does not compute distance.
 */
export async function listSessionV3CopiesForEmbeddings(ids: readonly string[]): Promise<{
  jobs: SessionV3EmbeddingJobRow[];
  embeddings: SessionV3ModelEmbeddingRow[];
  distances: SessionV3ReferenceDistanceRow[];
}> {
  const unique = [...new Set(ids.map((id) => text(id)).filter(Boolean))];
  const empty = { jobs: [] as SessionV3EmbeddingJobRow[], embeddings: [] as SessionV3ModelEmbeddingRow[], distances: [] as SessionV3ReferenceDistanceRow[] };
  if (!unique.length) return empty;
  if ((await resolveBackend()) === "memory") {
    const wanted = new Set(unique);
    return {
      jobs: jobsGlobal().jobs.filter((row) => wanted.has(row.session_embedding_id)),
      embeddings: jobsGlobal().embeddings.filter((row) => wanted.has(row.session_embedding_id)),
      distances: jobsGlobal().distances.filter((row) => wanted.has(row.session_embedding_id)),
    };
  }
  const supabase = createAdminClient();
  const jobs: SessionV3EmbeddingJobRow[] = [];
  const embeddings: SessionV3ModelEmbeddingRow[] = [];
  const distances: SessionV3ReferenceDistanceRow[] = [];
  for (let i = 0; i < unique.length; i += READ_CHUNK) {
    const chunk = unique.slice(i, i + READ_CHUNK);
    const [jobRows, embeddingRows, distanceRows] = await Promise.all([
      supabase.from("session_embedding_jobs").select("*").in("session_embedding_id", chunk),
      supabase.from("session_model_embeddings").select("*").in("session_embedding_id", chunk),
      supabase.from("session_reference_distances").select("*").in("session_embedding_id", chunk),
    ]);
    if (jobRows.error) {
      console.warn("[session-v3-embedding-jobs] stored job read failed:", jobRows.error.message);
    } else {
      for (const row of jobRows.data || []) {
        const mapped = mapJob(row as Record<string, unknown>);
        if (mapped) jobs.push(mapped);
      }
    }
    if (embeddingRows.error) {
      console.warn("[session-v3-embedding-jobs] stored model embedding read failed:", embeddingRows.error.message);
    } else {
      for (const row of embeddingRows.data || []) {
        const mapped = mapModelEmbedding(row as Record<string, unknown>);
        if (mapped) embeddings.push(mapped);
      }
    }
    if (distanceRows.error) {
      console.warn("[session-v3-embedding-jobs] stored distance read failed:", distanceRows.error.message);
    } else {
      for (const row of distanceRows.data || []) {
        const mapped = mapDistance(row as Record<string, unknown>);
        if (mapped) distances.push(mapped);
      }
    }
  }
  return { jobs, embeddings, distances };
}

export async function runSessionV3EmbeddingJob(
  job: SessionV3EmbeddingJobRow,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<SessionV3EmbeddingJobRow> {
  const next: SessionV3EmbeddingJobRow = { ...job, status: "running", error: null };
  await writeJob(next);
  try {
    const embedRequest = {
      model: next.embedding_model_id,
      pow_catalog_version: POW_CATALOG_VERSION,
      pow_catalog_revision: POW_CATALOG_REVISION,
      raw: flowcfgEmbedRawBody(next.session_raw),
    };
    next.embed_request = embedRequest;
    const pinnedVersion = Number(
      (next.reference_embeddings_sent as { version?: unknown } | null)?.version,
    );
    const version =
      Number.isInteger(pinnedVersion) && pinnedVersion > 0 ? pinnedVersion : undefined;
    const encoded = await requestV3FlowcfgEmbedding(next.session_raw, {
      model: next.embedding_model_id,
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
      problem_id: text(next.catalog_problem_id) || undefined,
      version,
    });
    next.embed_response = encoded.host_response;
    next.reference_embeddings_sent = {
      ...(next.reference_embeddings_sent ?? {}),
      session_embedding: encoded.embedding,
      model: encoded.model,
      model_version: encoded.model_version,
    };
    await writeModelEmbedding({
      id: makeId(),
      job_id: next.id,
      session_embedding_id: next.session_embedding_id,
      embedding_model_id: encoded.model,
      model_version: encoded.model_version,
      dim: FLOW_EMBEDDING_DIM,
      vector: encoded.embedding,
      taxonomies: encoded.taxonomies,
      host_response: encoded.host_response,
      created_at: nowIso(),
    });

    const problemId = text(next.catalog_problem_id);
    if (!problemId) {
      next.distance_status = "skipped";
      next.status = "done";
      return writeJob(next);
    }

    const catalog = await getFlowcfgCatalogProblem(problemId, {
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
    });
    if (catalog.ok) {
      next.problem_snapshot = catalog.problem.host_response;
      next.catalog_problem_id = catalog.problem.id;
      next.reference_embeddings_returned = catalog.problem.references;
    }

    const distance = await postFlowcfgProblemDistance({
      problemId: next.catalog_problem_id || problemId,
      model: next.embedding_model_id,
      raw: next.session_raw,
      embedding: encoded.embedding,
      version,
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
    });
    next.distance_request = distance.request;
    if (distance.ok) {
      next.distance_response = distance.result;
      next.distance_status = "stored";
      next.uncertainty_tree = {
        ...(next.uncertainty_tree ?? {}),
        returned: distanceUncertaintyTreeSection(distance.result),
      };
      const returned = returnedReferenceEmbeddings(distance.result);
      if (returned != null) next.reference_embeddings_returned = returned;
      await writeDistance({
        id: makeId(),
        job_id: next.id,
        session_embedding_id: next.session_embedding_id,
        embedding_model_id: next.embedding_model_id,
        catalog_problem_id: String(distance.result.problem_id || next.catalog_problem_id || problemId),
        result: distance.result,
        created_at: nowIso(),
      });
    } else {
      next.distance_response =
        distance.payload && typeof distance.payload === "object"
          ? (distance.payload as Record<string, unknown>)
          : { status: distance.status };
      next.distance_status = distance.unavailable ? "unavailable" : "error";
    }
    next.status = "done";
    return writeJob(next);
  } catch (error) {
    next.status = "failed";
    next.error = error instanceof Error ? error.message : String(error);
    if (!next.distance_status) next.distance_status = "error";
    await writeJob(next);
    return next;
  }
}

export async function enqueueAndRunV3EmbeddingJobs(input: {
  stored: JobSession;
  apiKey?: string | null;
  timeoutMs?: number;
}): Promise<SessionV3EmbeddingJobRow[]> {
  const snapshots = await loadFlowAndRegion(
    input.stored.flow_id,
    input.stored.run_id || input.stored.id,
  );
  const jobs = FLOW_EMBEDDING_V3_MODEL_IDS.filter(isFlowEmbeddingV3ModelId).map((model) =>
    queuedJob({ stored: input.stored, model, snapshots }),
  );
  await Promise.all(jobs.map((job) => writeJob(job)));
  return Promise.all(jobs.map((job) => runSessionV3EmbeddingJob(job, input)));
}

async function listQueuedJobs(limit: number): Promise<SessionV3EmbeddingJobRow[]> {
  if ((await resolveBackend()) === "memory") {
    return jobsGlobal()
      .jobs.filter((job) => job.status === "queued")
      .slice(0, limit);
  }
  const { data, error } = await createAdminClient()
    .from("session_embedding_jobs")
    .select("*")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) {
    console.warn("[session-v3-embedding-jobs] queued list failed:", error.message);
    return [];
  }
  return (data || [])
    .map((row) => mapJob(row as Record<string, unknown>))
    .filter((row): row is SessionV3EmbeddingJobRow => row !== null);
}

function mapJob(row: Record<string, unknown>): SessionV3EmbeddingJobRow | null {
  const model = text(row.embedding_model_id);
  if (!isFlowEmbeddingV3ModelId(model)) return null;
  const raw = row.session_raw;
  if (!raw || typeof raw !== "object") return null;
  return {
    id: String(row.id),
    owner_user_id: text(row.owner_user_id) || null,
    session_embedding_id: String(row.session_embedding_id),
    flow_id: text(row.flow_id) || null,
    run_id: text(row.run_id) || null,
    region_id: text(row.region_id) || null,
    embedding_model_id: model,
    status: (text(row.status) || "queued") as SessionV3EmbeddingJobStatus,
    catalog_problem_id: text(row.catalog_problem_id) || null,
    flow_snapshot: (row.flow_snapshot as Record<string, unknown> | null) ?? null,
    region_snapshot: (row.region_snapshot as Record<string, unknown> | null) ?? null,
    session_raw: raw as FlowEmbeddingRaw,
    problem_snapshot: (row.problem_snapshot as Record<string, unknown> | null) ?? null,
    uncertainty_tree: (row.uncertainty_tree as Record<string, unknown> | null) ?? null,
    reference_embeddings_sent: (row.reference_embeddings_sent as Record<string, unknown> | null) ?? null,
    reference_embeddings_returned: row.reference_embeddings_returned ?? null,
    embed_request: (row.embed_request as Record<string, unknown> | null) ?? null,
    embed_response: (row.embed_response as Record<string, unknown> | null) ?? null,
    distance_request: (row.distance_request as Record<string, unknown> | null) ?? null,
    distance_response: (row.distance_response as Record<string, unknown> | null) ?? null,
    distance_status: (text(row.distance_status) || null) as SessionV3DistanceStatus | null,
    error: text(row.error) || null,
    created_at: String(row.created_at || nowIso()),
    updated_at: String(row.updated_at || nowIso()),
  };
}

export async function drainSessionV3EmbeddingJobs(): Promise<string[]> {
  const queued = await listQueuedJobs(SESSION_V3_EMBEDDING_JOB_DRAIN_CAP);
  const ids: string[] = [];
  for (const job of queued) {
    const ran = await runSessionV3EmbeddingJob(job);
    ids.push(ran.id);
  }
  return ids;
}
