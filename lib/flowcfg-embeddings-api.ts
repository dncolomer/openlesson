/**
 * HTTP client for the private flowcfg embeddings host.
 * Custom POST /v1/embed with Bearer auth and structured Path raw.
 * Paid POST /v1/uncertainty-models (same Bearer) returns a SessionBranchModel tree.
 * Omits `model` unless a Path model id is given so the host picks the live
 * learned id; the result stores the id the host reports. Multimodal encode
 * is not an app offering.
 */

import {
  recoverFlowEmbeddingRaw,
  type FlowEmbeddingRaw,
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_MODEL_ID,
  isFlowEmbeddingPathModelId,
  isFlowEmbeddingV3ModelId,
  parseFlowEmbeddingChannelVectors,
  type FlowEmbeddingChannelVectors,
  type FlowEmbeddingPathModelId,
  type FlowEmbeddingV3ModelId,
} from "@/lib/flow-embedding";
import {
  POW_CATALOG_REVISION,
  POW_CATALOG_VERSION,
  PowCatalogRejectedError,
} from "@/lib/pow-catalog";
import { hydrateSessionBranchModel, type SessionBranchModel } from "@/lib/session-branch-model";

export { POW_CATALOG_VERSION } from "@/lib/pow-catalog";

export const FLOWCFG_EMBEDDINGS_MODEL = FLOW_EMBEDDING_MODEL_ID;

export type FlowcfgEmbeddingsResult = {
  embedding: number[];
  channel_vectors: FlowEmbeddingChannelVectors;
  model: FlowEmbeddingPathModelId;
};

function baseUrl(): string {
  return String(process.env.FLOWCFG_EMBEDDINGS_BASE_URL || "").replace(/\/+$/, "");
}

function apiKey(): string {
  return String(process.env.FLOWCFG_EMBEDDINGS_API_KEY || "");
}

export function flowcfgEmbeddingsConfigured(): boolean {
  return Boolean(baseUrl() && apiKey());
}

function requireHost(options?: { apiKey?: string | null }): { origin: string; key: string } {
  const origin = baseUrl();
  const key = String(options?.apiKey || "").trim() || apiKey();
  if (!origin || !key) {
    throw new Error("FLOWCFG_EMBEDDINGS_BASE_URL and FLOWCFG_EMBEDDINGS_API_KEY are required");
  }
  return { origin, key };
}

function hostLacksCatalogV2(status: number): boolean {
  return status === 404 || status === 405 || status === 501;
}

function hostRejectsUnknownField(status: number): boolean {
  return status === 400 || hostLacksCatalogV2(status);
}

function hostErrorMessage(payload: unknown, status: number, label: string): string {
  const error =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as { error?: { message?: unknown } }).error
      : null;
  if (error && typeof error.message === "string" && error.message.trim()) {
    return error.message;
  }
  return `${label} HTTP ${status}`;
}

function asRaw(input: FlowEmbeddingRaw | unknown): FlowEmbeddingRaw {
  const recovered = recoverFlowEmbeddingRaw(input);
  if (recovered) return recovered;
  throw new Error("flowcfg embeddings: recoverable raw is required");
}

export function flowcfgEmbedRawBody(raw: FlowEmbeddingRaw) {
  return {
    genModel: raw.genModel,
    projectedPolicy: raw.projectedPolicy,
    pow: raw.pow,
  };
}

function embedRequestBody(raw: FlowEmbeddingRaw) {
  return flowcfgEmbedRawBody(raw);
}

export type RequestFlowcfgEmbeddingsOptions = {
  /** Org `emb_` key when present. Falls back to `FLOWCFG_EMBEDDINGS_API_KEY`. */
  apiKey?: string | null;
  /** Path model to request. Omit so the host reports the live learned id. */
  model?: FlowEmbeddingPathModelId;
  /** Abort the host request after this many milliseconds. */
  timeoutMs?: number;
  problem_id?: string | null;
  version?: number | null;
};

async function postFlowcfgEmbed(
  origin: string,
  key: string,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<{
  response: Response;
  payload: {
    model?: unknown;
    embedding?: unknown;
    channel_vectors?: unknown;
    data?: unknown;
    object?: unknown;
    error?: { message?: unknown };
  } | null;
}> {
  const response = await fetch(`${origin}/v1/embed`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    ...(Number.isFinite(timeoutMs) && timeoutMs > 0
      ? { signal: AbortSignal.timeout(timeoutMs) }
      : {}),
  }).catch((error) => {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(`flowcfg embeddings: timed out after ${timeoutMs}ms`);
    }
    throw error;
  });
  const payload = (await response.json().catch(() => null)) as {
    model?: unknown;
    embedding?: unknown;
    channel_vectors?: unknown;
    data?: unknown;
    object?: unknown;
    error?: { message?: unknown };
  } | null;
  return { response, payload };
}

export async function requestFlowcfgEmbeddings(
  rawInput: FlowEmbeddingRaw | unknown,
  options?: RequestFlowcfgEmbeddingsOptions,
): Promise<FlowcfgEmbeddingsResult> {
  const raw = asRaw(rawInput);
  const requested = options?.model;
  const { origin, key } = requireHost(options);
  const timeoutMs = Number(options?.timeoutMs);
  const body: Record<string, unknown> = {
    pow_catalog_version: POW_CATALOG_VERSION,
    pow_catalog_revision: POW_CATALOG_REVISION,
    raw: embedRequestBody(raw),
  };
  if (requested) body.model = requested;
  const problemId = optionalText(options?.problem_id);
  if (problemId) body.problem_id = problemId;
  if (options?.version != null && Number.isInteger(options.version) && options.version > 0) {
    body.version = options.version;
  }
  let { response, payload } = await postFlowcfgEmbed(origin, key, body, timeoutMs);
  if (
    !response.ok &&
    response.status !== 422 &&
    hostRejectsUnknownField(response.status) &&
    (body.problem_id != null || body.version != null)
  ) {
    const retryBody = { ...body };
    delete retryBody.version;
    ({ response, payload } = await postFlowcfgEmbed(origin, key, retryBody, timeoutMs));
    if (
      !response.ok &&
      response.status !== 422 &&
      hostRejectsUnknownField(response.status) &&
      retryBody.problem_id != null
    ) {
      delete retryBody.problem_id;
      ({ response, payload } = await postFlowcfgEmbed(origin, key, retryBody, timeoutMs));
    }
  }
  if (payload && (payload.object !== undefined || payload.data !== undefined)) {
    throw new Error("flowcfg embeddings: OpenAI envelope is not supported");
  }
  if (!response.ok) {
    const message = hostErrorMessage(payload, response.status, "flowcfg embeddings");
    if (response.status === 422) {
      console.error(
        `[flowcfg-embeddings] PoW catalog refused (HTTP 422) catalog=${POW_CATALOG_VERSION}: ${message}`,
      );
      throw new PowCatalogRejectedError(message);
    }
    throw new Error(message);
  }
  const embedding = Array.isArray(payload?.embedding)
    ? payload.embedding.filter((n): n is number => typeof n === "number" && Number.isFinite(n))
    : [];
  if (embedding.length !== FLOW_EMBEDDING_DIM) {
    throw new Error(`flowcfg embeddings: expected ${FLOW_EMBEDDING_DIM}-d Path vector`);
  }
  const channel_vectors =
    parseFlowEmbeddingChannelVectors(payload?.channel_vectors) ?? { path: embedding };
  const reported = typeof payload?.model === "string" ? payload.model.trim() : "";
  if (!isFlowEmbeddingPathModelId(reported)) {
    throw new Error(
      `flowcfg embeddings: host answered with model '${reported || "(missing)"}'`,
    );
  }
  return { embedding, channel_vectors, model: reported };
}

export const FLOWCFG_SKILLS_PATH = "/v1/skills";
export const FLOWCFG_V4_SKILLS_MODEL = "flowcfg-v4-skills";

export type FlowcfgV3EmbeddingsResult = {
  embedding: number[];
  model: FlowEmbeddingV3ModelId;
  model_version: string | null;
  taxonomies: unknown;
  host_response: Record<string, unknown>;
};

export type FlowcfgV4SkillsRequest = {
  probabilities?: unknown[];
  traces?: unknown[];
  pow_catalog_version?: string;
  apiKey?: string | null;
  timeoutMs?: number;
};

export type FlowcfgV4SkillsResult = {
  status: "ready" | "insufficient_sessions";
  session_count: number;
  min_sessions: number;
  taxonomies: unknown;
  model: string;
  model_version: string | null;
  host_response: Record<string, unknown>;
};

export type RequestV3FlowcfgEmbeddingOptions = {
  model: FlowEmbeddingV3ModelId;
  apiKey?: string | null;
  timeoutMs?: number;
  problem_id?: string | null;
  version?: number | null;
};

export async function requestV3FlowcfgEmbedding(
  rawInput: FlowEmbeddingRaw | unknown,
  options: RequestV3FlowcfgEmbeddingOptions,
): Promise<FlowcfgV3EmbeddingsResult> {
  const raw = asRaw(rawInput);
  const requested = options.model;
  if (!isFlowEmbeddingV3ModelId(requested)) {
    throw new Error(`flowcfg embeddings: v3 model '${String(requested)}' is not selectable`);
  }
  const { origin, key } = requireHost(options);
  const timeoutMs = Number(options.timeoutMs);
  const body: Record<string, unknown> = {
    model: requested,
    pow_catalog_version: POW_CATALOG_VERSION,
    pow_catalog_revision: POW_CATALOG_REVISION,
    raw: embedRequestBody(raw),
  };
  const problemId = optionalText(options.problem_id);
  if (problemId) body.problem_id = problemId;
  if (options.version != null && Number.isInteger(options.version) && options.version > 0) {
    body.version = options.version;
  }
  let { response, payload } = await postFlowcfgEmbed(origin, key, body, timeoutMs);
  if (
    !response.ok &&
    response.status !== 422 &&
    hostRejectsUnknownField(response.status) &&
    (body.problem_id != null || body.version != null)
  ) {
    const retryBody = { ...body };
    delete retryBody.version;
    ({ response, payload } = await postFlowcfgEmbed(origin, key, retryBody, timeoutMs));
    if (
      !response.ok &&
      response.status !== 422 &&
      hostRejectsUnknownField(response.status) &&
      retryBody.problem_id != null
    ) {
      delete retryBody.problem_id;
      ({ response, payload } = await postFlowcfgEmbed(origin, key, retryBody, timeoutMs));
    }
  }
  if (payload && (payload.object !== undefined || payload.data !== undefined)) {
    throw new Error("flowcfg embeddings: OpenAI envelope is not supported");
  }
  if (!response.ok) {
    const message = hostErrorMessage(payload, response.status, "flowcfg embeddings");
    if (response.status === 422) {
      console.error(
        `[flowcfg-embeddings] PoW catalog refused (HTTP 422) catalog=${POW_CATALOG_VERSION}: ${message}`,
      );
      throw new PowCatalogRejectedError(message);
    }
    throw new Error(message);
  }
  const embedding = Array.isArray(payload?.embedding)
    ? payload.embedding.filter((n): n is number => typeof n === "number" && Number.isFinite(n))
    : [];
  if (embedding.length !== FLOW_EMBEDDING_DIM) {
    throw new Error(`flowcfg embeddings: expected ${FLOW_EMBEDDING_DIM}-d Path vector`);
  }
  const reported = typeof payload?.model === "string" ? payload.model.trim() : "";
  if (!isFlowEmbeddingV3ModelId(reported)) {
    throw new Error(
      `flowcfg embeddings: host answered with model '${reported || "(missing)"}'`,
    );
  }
  const extra = (payload ?? {}) as Record<string, unknown>;
  const modelVersion =
    typeof extra.model_version === "string" && extra.model_version.trim()
      ? extra.model_version.trim()
      : null;
  return {
    embedding,
    model: reported,
    model_version: modelVersion,
    taxonomies: extra.taxonomies ?? null,
    host_response: extra,
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/**
 * POST /v1/skills. Returns null when the host is unconfigured or unreachable
 * so callers can keep a clean fallback.
 */
export async function requestV4SkillsModel(
  input: FlowcfgV4SkillsRequest,
): Promise<FlowcfgV4SkillsResult | null> {
  const timeoutMs = Number(input.timeoutMs);
  const body: Record<string, unknown> = {
    model: FLOWCFG_V4_SKILLS_MODEL,
    pow_catalog_version: input.pow_catalog_version || POW_CATALOG_VERSION,
  };
  if (Array.isArray(input.probabilities)) body.probabilities = input.probabilities;
  if (Array.isArray(input.traces)) body.traces = input.traces;
  if (!Array.isArray(input.probabilities) && !Array.isArray(input.traces)) {
    return {
      status: "insufficient_sessions",
      session_count: 0,
      min_sessions: 3,
      taxonomies: null,
      model: FLOWCFG_V4_SKILLS_MODEL,
      model_version: "4.0.0",
      host_response: { status: "insufficient_sessions", session_count: 0, min_sessions: 3 },
    };
  }
  let origin: string;
  let key: string;
  try {
    ({ origin, key } = requireHost(input));
  } catch {
    return null;
  }
  try {
    const response = await fetch(`${origin}${FLOWCFG_SKILLS_PATH}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      ...(Number.isFinite(timeoutMs) && timeoutMs > 0
        ? { signal: AbortSignal.timeout(timeoutMs) }
        : {}),
    });
    const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok || !payload) return null;
    const status = payload.status === "ready" ? "ready" : "insufficient_sessions";
    const sessionCount = Number(payload.session_count);
    return {
      status,
      session_count: Number.isFinite(sessionCount) ? Math.max(0, Math.round(sessionCount)) : 0,
      min_sessions: 3,
      taxonomies: payload.taxonomies ?? null,
      model: typeof payload.model === "string" ? payload.model : FLOWCFG_V4_SKILLS_MODEL,
      model_version:
        typeof payload.model_version === "string" && payload.model_version.trim()
          ? payload.model_version.trim()
          : "4.0.0",
      host_response: asRecord(payload) ?? { ...payload },
    };
  } catch {
    return null;
  }
}

export const FLOWCFG_UNCERTAINTY_MODELS_PATH = "/v1/uncertainty-models";
export const FLOWCFG_UNCERTAINTY_MODEL_DEPTH_DEFAULT = 4;
export const FLOWCFG_UNCERTAINTY_MODEL_DEPTH_MAX = 5;

export type FlowcfgUncertaintyModelRequest = {
  problem: string;
  subject?: string | null;
  level?: string | null;
  answer?: string | null;
  misconceptions?: readonly string[] | null;
  depth?: number | null;
};

export type FlowcfgUncertaintyModelResult = {
  id: string;
  input_hash: string;
  depth: number;
  cached: boolean;
  spend_usd: number;
  created_at?: number;
  model: SessionBranchModel;
};

function optionalText(value: unknown): string | undefined {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  return text || undefined;
}

function clampUncertaintyDepth(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return FLOWCFG_UNCERTAINTY_MODEL_DEPTH_DEFAULT;
  return Math.max(1, Math.min(FLOWCFG_UNCERTAINTY_MODEL_DEPTH_MAX, n));
}

function parseUncertaintyModelPayload(
  payload: Record<string, unknown> | null,
  status: number,
  ok: boolean,
): FlowcfgUncertaintyModelResult {
  if (!ok) {
    throw new Error(hostErrorMessage(payload, status, "flowcfg uncertainty models"));
  }
  const id = optionalText(payload?.id);
  if (!id) throw new Error("flowcfg uncertainty models: missing id");
  const model = hydrateSessionBranchModel(payload?.model);
  if (!model?.branches.length) {
    throw new Error("flowcfg uncertainty models: host returned an invalid tree");
  }
  const inputHash = optionalText(payload?.input_hash) ?? "";
  const spend = Number(payload?.spend_usd);
  const created = Number(payload?.created_at);
  return {
    id,
    input_hash: inputHash,
    depth: clampUncertaintyDepth(payload?.depth),
    cached: payload?.cached === true,
    spend_usd: Number.isFinite(spend) ? spend : 0,
    created_at: Number.isFinite(created) ? created : undefined,
    model,
  };
}

function uncertaintyRequestBody(input: FlowcfgUncertaintyModelRequest): Record<string, unknown> {
  const problem = optionalText(input.problem);
  if (!problem) throw new Error("A problem is required.");
  const body: Record<string, unknown> = {
    problem,
    depth: clampUncertaintyDepth(input.depth ?? FLOWCFG_UNCERTAINTY_MODEL_DEPTH_DEFAULT),
    pow_catalog_version: POW_CATALOG_VERSION,
  };
  const subject = optionalText(input.subject);
  const level = optionalText(input.level);
  const answer = optionalText(input.answer);
  if (subject) body.subject = subject;
  if (level) body.level = level;
  if (answer) body.answer = answer;
  const misconceptions = (input.misconceptions ?? [])
    .map((row) => optionalText(row))
    .filter((row): row is string => Boolean(row));
  if (misconceptions.length) body.misconceptions = misconceptions;
  return body;
}

export async function requestFlowcfgUncertaintyModel(
  input: FlowcfgUncertaintyModelRequest,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<FlowcfgUncertaintyModelResult> {
  const { origin, key } = requireHost(options);
  const timeoutMs = Number(options?.timeoutMs);
  const response = await fetch(`${origin}${FLOWCFG_UNCERTAINTY_MODELS_PATH}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(uncertaintyRequestBody(input)),
    ...(Number.isFinite(timeoutMs) && timeoutMs > 0
      ? { signal: AbortSignal.timeout(timeoutMs) }
      : {}),
  }).catch((error) => {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(`flowcfg uncertainty models: timed out after ${timeoutMs}ms`);
    }
    throw error;
  });
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return parseUncertaintyModelPayload(payload, response.status, response.ok);
}

export async function getFlowcfgUncertaintyModel(
  id: string,
  options?: { apiKey?: string | null },
): Promise<FlowcfgUncertaintyModelResult> {
  const modelId = optionalText(id);
  if (!modelId) throw new Error("An uncertainty-model id is required.");
  const { origin, key } = requireHost(options);
  const response = await fetch(
    `${origin}${FLOWCFG_UNCERTAINTY_MODELS_PATH}/${encodeURIComponent(modelId)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${key}` },
    },
  );
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return parseUncertaintyModelPayload(payload, response.status, response.ok);
}

export const FLOWCFG_PROBLEMS_PATH = "/v1/problems";
export const FLOWCFG_CATALOG_PROBLEMS_PATH = "/v1/catalog/problems";

export type FlowcfgReferenceSource = "reference" | "generated";
export type FlowcfgAuthoredVisibility = "key" | "org" | "public";

export type FlowcfgDraftStatus = {
  exists: boolean;
  updated_at: number | null;
  base_version: number | null;
  content_hash: string | null;
  differs_from_published: boolean;
};

export type FlowcfgCatalogProblem = {
  id: string;
  slug?: string;
  title?: string;
  statement?: string;
  tags: string[];
  starting_canvas: unknown;
  visibility?: FlowcfgAuthoredVisibility;
  version: number | null;
  published_version: number | null;
  draft?: FlowcfgDraftStatus | null;
  references: unknown[];
  reference_source?: FlowcfgReferenceSource;
  reference_count?: number;
  host_response: Record<string, unknown>;
};

export type FlowcfgReadyCatalogProblem = {
  id: string;
  slug?: string;
  title: string;
  statement: string;
  tags: string[];
  version: number | null;
  visibility?: FlowcfgAuthoredVisibility;
  starting_canvas: unknown;
  reference_count: number;
  labelled_count: number;
  has_tree: boolean;
};

export type CreateFlowcfgCatalogProblemInput = {
  title: string;
  statement: string;
  slug?: string;
  id?: string;
  source?: string;
  external_ref?: string;
  tags?: string[];
  starting_canvas?: unknown;
  activity_settings?: Record<string, unknown>;
  visibility?: FlowcfgAuthoredVisibility;
  draft_only?: boolean;
  expected_base_version?: number | null;
  correction?: boolean;
  /** Path raw from an optional Reference Mode canvas solve. Omit so the host generates a reference. */
  raw?: FlowEmbeddingRaw | unknown;
  apiKey?: string | null;
  timeoutMs?: number;
};

export type FlowcfgProblemUncertaintyTree = {
  id: string;
  problem_id: string;
  tree_source: "generated" | "professor";
  tree: unknown;
  host_response: Record<string, unknown>;
};

export type FlowcfgCatalogDatasetPage = {
  problem_id: string;
  total: number;
  records: unknown[];
  host_response: Record<string, unknown>;
};

function parseReferenceSource(value: unknown): FlowcfgReferenceSource | undefined {
  if (value === "generated") return "generated";
  if (value === "reference" || value === "professor") return "reference";
  return undefined;
}

export function normalizeFlowcfgTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const tag = item.trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
  }
  return out;
}

function parseDraftStatus(value: unknown): FlowcfgDraftStatus | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  return {
    exists: row.exists === true,
    updated_at: typeof row.updated_at === "number" ? row.updated_at : null,
    base_version: typeof row.base_version === "number" ? row.base_version : null,
    content_hash: optionalText(row.content_hash) ?? null,
    differs_from_published: row.differs_from_published === true,
  };
}

function parseVisibility(value: unknown): FlowcfgAuthoredVisibility | undefined {
  return value === "key" || value === "org" || value === "public" ? value : undefined;
}

function parseReferenceList(payload: Record<string, unknown> | null): unknown[] {
  if (!payload) return [];
  if (Array.isArray(payload.reference_embeddings)) return payload.reference_embeddings;
  if (Array.isArray(payload.references)) return payload.references;
  return [];
}

function firstReferenceSource(references: unknown[]): FlowcfgReferenceSource | undefined {
  for (const row of references) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const source = parseReferenceSource((row as { reference_source?: unknown }).reference_source);
    if (source) return source;
  }
  return undefined;
}

function labelledCountFromDataset(dataset: unknown): number {
  if (typeof dataset === "number" && Number.isFinite(dataset)) return Math.max(0, Math.round(dataset));
  if (!dataset || typeof dataset !== "object" || Array.isArray(dataset)) return 0;
  const rec = dataset as Record<string, unknown>;
  const counts = rec.counts;
  if (typeof counts === "number" && Number.isFinite(counts)) return Math.max(0, Math.round(counts));
  if (counts && typeof counts === "object" && !Array.isArray(counts)) {
    const inner = counts as Record<string, unknown>;
    const total = Number(inner.total ?? inner.simulated ?? inner.records ?? inner.count);
    if (Number.isFinite(total) && total > 0) return Math.round(total);
    let sum = 0;
    for (const value of Object.values(inner)) {
      const n = Number(value);
      if (Number.isFinite(n)) sum += n;
    }
    if (sum > 0) return Math.round(sum);
  }
  const total = Number(rec.total ?? rec.record_count);
  return Number.isFinite(total) && total > 0 ? Math.round(total) : 0;
}

function catalogProblemFromPayload(
  payload: Record<string, unknown>,
  fallbackId?: string,
): FlowcfgCatalogProblem {
  const references = parseReferenceList(payload);
  const id = optionalText(payload.id) ?? fallbackId ?? "";
  const referenceCount = Number(payload.reference_count);
  const versionRaw = Number(payload.version ?? payload.published_version);
  const publishedRaw = Number(payload.published_version ?? payload.latest_version ?? payload.version);
  return {
    id,
    slug: optionalText(payload.slug),
    title: optionalText(payload.title),
    statement: optionalText(payload.statement ?? payload.problem),
    tags: normalizeFlowcfgTags(payload.tags),
    starting_canvas: payload.starting_canvas ?? null,
    visibility: parseVisibility(payload.visibility),
    version: Number.isInteger(versionRaw) && versionRaw > 0 ? versionRaw : null,
    published_version: Number.isInteger(publishedRaw) && publishedRaw > 0 ? publishedRaw : null,
    draft: parseDraftStatus(payload.draft),
    references,
    reference_source: firstReferenceSource(references) ?? parseReferenceSource(payload.reference_source),
    reference_count: Number.isFinite(referenceCount) ? Math.max(0, Math.round(referenceCount)) : references.length,
    host_response: payload,
  };
}

async function hostJson(
  path: string,
  init: {
    method: "GET" | "POST" | "PUT" | "PATCH";
    body?: unknown;
    apiKey?: string | null;
    timeoutMs?: number;
    label: string;
  },
): Promise<{ ok: boolean; status: number; payload: Record<string, unknown> | null }> {
  const { origin, key } = requireHost({ apiKey: init.apiKey });
  const timeoutMs = Number(init.timeoutMs);
  const response = await fetch(`${origin}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    ...(Number.isFinite(timeoutMs) && timeoutMs > 0 ? { signal: AbortSignal.timeout(timeoutMs) } : {}),
  }).catch((error) => {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(`${init.label}: timed out after ${timeoutMs}ms`);
    }
    throw error;
  });
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: response.ok, status: response.status, payload };
}

export async function getFlowcfgCatalogProblem(
  problemId: string,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<
  { ok: true; problem: FlowcfgCatalogProblem } | { ok: false; status: number; payload: unknown }
> {
  const id = optionalText(problemId);
  if (!id) return { ok: false, status: 400, payload: { error: { message: "problem id is required" } } };
  const { origin, key } = requireHost(options);
  const timeoutMs = Number(options?.timeoutMs);
  const response = await fetch(`${origin}${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(id)}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${key}` },
    ...(Number.isFinite(timeoutMs) && timeoutMs > 0
      ? { signal: AbortSignal.timeout(timeoutMs) }
      : {}),
  }).catch((error) => {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(`flowcfg catalog problem: timed out after ${timeoutMs}ms`);
    }
    throw error;
  });
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok || !payload) {
    return { ok: false, status: response.status, payload };
  }
  const problem = catalogProblemFromPayload(payload, id);
  if (!problem.id) return { ok: false, status: response.status, payload };
  return { ok: true, problem };
}

export type ListFlowcfgProblemsOptions = {
  apiKey?: string | null;
  timeoutMs?: number;
  tags?: string[];
  q?: string;
  scope?: "mine" | "public" | "all";
  visibility?: FlowcfgAuthoredVisibility;
  cursor?: string;
  limit?: number;
};

function problemsQuery(options?: ListFlowcfgProblemsOptions): string {
  const params = new URLSearchParams();
  const tags = (options?.tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean);
  if (tags.length) params.set("tags", tags.join(","));
  const q = optionalText(options?.q);
  if (q) params.set("q", q);
  if (options?.scope) params.set("scope", options.scope);
  if (options?.visibility) params.set("visibility", options.visibility);
  const cursor = optionalText(options?.cursor);
  if (cursor) params.set("cursor", cursor);
  if (options?.limit && Number.isFinite(options.limit)) params.set("limit", String(options.limit));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function listFlowcfgProblems(
  options?: ListFlowcfgProblemsOptions,
): Promise<FlowcfgCatalogProblem[]> {
  const query = problemsQuery(options);
  const { ok, payload } = await hostJson(`${FLOWCFG_PROBLEMS_PATH}${query}`, {
    method: "GET",
    apiKey: options?.apiKey,
    timeoutMs: options?.timeoutMs,
    label: "flowcfg catalog problems",
  });
  if (!ok || !payload) return [];
  const rows = Array.isArray(payload.problems) ? payload.problems : [];
  return rows
    .filter((row): row is Record<string, unknown> => !!row && typeof row === "object" && !Array.isArray(row))
    .map((row) => catalogProblemFromPayload(row))
    .filter((row) => row.id);
}

export type FlowcfgTagCount = { tag: string; count: number };

export async function listFlowcfgTags(options?: {
  apiKey?: string | null;
  timeoutMs?: number;
  scope?: "mine" | "public" | "all";
}): Promise<FlowcfgTagCount[]> {
  const params = options?.scope ? `?scope=${encodeURIComponent(options.scope)}` : "";
  const { ok, payload } = await hostJson(`/v1/tags${params}`, {
    method: "GET",
    apiKey: options?.apiKey,
    timeoutMs: options?.timeoutMs,
    label: "flowcfg tags",
  });
  if (!ok || !payload) return [];
  const rows = Array.isArray(payload.tags) ? payload.tags : [];
  return rows
    .map((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) return null;
      const rec = row as Record<string, unknown>;
      const tag = optionalText(rec.tag);
      const count = Number(rec.count);
      if (!tag) return null;
      return { tag, count: Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0 };
    })
    .filter((row): row is FlowcfgTagCount => row !== null);
}

export async function createFlowcfgCatalogProblem(
  input: CreateFlowcfgCatalogProblemInput,
): Promise<FlowcfgCatalogProblem> {
  const title = optionalText(input.title);
  const statement = optionalText(input.statement);
  if (!title) throw new Error("A title is required.");
  if (!statement) throw new Error("A problem is required.");
  const body: Record<string, unknown> = { title, statement };
  const slug = optionalText(input.slug);
  if (slug) body.slug = slug;
  const id = optionalText(input.id);
  if (id) body.id = id;
  const source = optionalText(input.source);
  if (source) body.source = source;
  const externalRef = optionalText(input.external_ref);
  if (externalRef) body.external_ref = externalRef;
  if (input.tags) body.tags = normalizeFlowcfgTags(input.tags);
  if (input.starting_canvas !== undefined) body.starting_canvas = input.starting_canvas;
  if (input.activity_settings) body.activity_settings = input.activity_settings;
  if (input.visibility) body.visibility = input.visibility;
  if (input.draft_only === true) body.draft_only = true;
  if (input.expected_base_version != null) body.expected_base_version = input.expected_base_version;
  if (input.correction === true) body.correction = true;
  if (input.raw !== undefined) {
    body.raw = flowcfgEmbedRawBody(asRaw(input.raw));
  }
  let { ok, status, payload } = await hostJson(FLOWCFG_PROBLEMS_PATH, {
    method: "POST",
    body,
    apiKey: input.apiKey,
    timeoutMs: input.timeoutMs,
    label: "flowcfg create problem",
  });
  if (
    (!ok || !payload) &&
    hostRejectsUnknownField(status) &&
    (body.draft_only != null ||
      body.tags != null ||
      body.starting_canvas !== undefined ||
      body.correction != null ||
      body.expected_base_version != null)
  ) {
    const legacy: Record<string, unknown> = { title, statement };
    if (slug) legacy.slug = slug;
    if (id) legacy.id = id;
    if (source) legacy.source = source;
    if (externalRef) legacy.external_ref = externalRef;
    if (input.raw !== undefined) legacy.raw = body.raw;
    const retry = await hostJson(FLOWCFG_PROBLEMS_PATH, {
      method: "POST",
      body: legacy,
      apiKey: input.apiKey,
      timeoutMs: input.timeoutMs,
      label: "flowcfg create problem",
    });
    ok = retry.ok;
    status = retry.status;
    payload = retry.payload;
  }
  if (!ok || !payload) {
    throw new Error(hostErrorMessage(payload, status, "flowcfg create problem"));
  }
  const problem = catalogProblemFromPayload(payload);
  if (!problem.id) throw new Error("flowcfg create problem: missing id");
  return problem;
}

export async function putFlowcfgProblemDraft(input: {
  problemId: string;
  title?: string;
  statement?: string;
  tags?: string[];
  starting_canvas?: unknown;
  activity_settings?: Record<string, unknown>;
  expected_base_version?: number | null;
  apiKey?: string | null;
  timeoutMs?: number;
}): Promise<FlowcfgCatalogProblem> {
  const problemId = optionalText(input.problemId);
  if (!problemId) throw new Error("problem id is required");
  const body: Record<string, unknown> = {};
  const title = optionalText(input.title);
  const statement = optionalText(input.statement);
  if (title) body.title = title;
  if (statement) body.statement = statement;
  if (input.tags) body.tags = normalizeFlowcfgTags(input.tags);
  if (input.starting_canvas !== undefined) body.starting_canvas = input.starting_canvas;
  if (input.activity_settings) body.activity_settings = input.activity_settings;
  if (input.expected_base_version != null) body.expected_base_version = input.expected_base_version;
  let { ok, status, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(problemId)}/draft`,
    {
      method: "PUT",
      body,
      apiKey: input.apiKey,
      timeoutMs: input.timeoutMs,
      label: "flowcfg problem draft",
    },
  );
  if ((!ok || !payload) && hostLacksCatalogV2(status)) {
    const legacy: Record<string, unknown> = {};
    if (title) legacy.title = title;
    if (statement) legacy.statement = statement;
    const retry = await hostJson(`${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(problemId)}`, {
      method: "PATCH",
      body: legacy,
      apiKey: input.apiKey,
      timeoutMs: input.timeoutMs,
      label: "flowcfg problem draft",
    });
    ok = retry.ok;
    status = retry.status;
    payload = retry.payload;
  }
  if (!ok || !payload) {
    throw new Error(hostErrorMessage(payload, status, "flowcfg problem draft"));
  }
  return catalogProblemFromPayload(payload, problemId);
}

export async function getFlowcfgProblemDraft(
  problemId: string,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<
  { ok: true; problem: FlowcfgCatalogProblem } | { ok: false; status: number; payload: unknown }
> {
  const id = optionalText(problemId);
  if (!id) return { ok: false, status: 400, payload: { error: { message: "problem id is required" } } };
  const { ok, status, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(id)}/draft`,
    {
      method: "GET",
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
      label: "flowcfg problem draft",
    },
  );
  if (!ok || !payload) return { ok: false, status, payload };
  return { ok: true, problem: catalogProblemFromPayload(payload, id) };
}

export async function publishFlowcfgProblem(input: {
  problemId: string;
  expected_base_version?: number | null;
  correction?: boolean;
  apiKey?: string | null;
  timeoutMs?: number;
}): Promise<FlowcfgCatalogProblem> {
  const problemId = optionalText(input.problemId);
  if (!problemId) throw new Error("problem id is required");
  const body: Record<string, unknown> = {};
  if (input.expected_base_version != null) body.expected_base_version = input.expected_base_version;
  if (input.correction === true) body.correction = true;
  const { ok, status, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(problemId)}/publish`,
    {
      method: "POST",
      body,
      apiKey: input.apiKey,
      timeoutMs: input.timeoutMs,
      label: "flowcfg publish problem",
    },
  );
  if ((!ok || !payload) && hostLacksCatalogV2(status)) {
    const existing = await getFlowcfgCatalogProblem(problemId, {
      apiKey: input.apiKey,
      timeoutMs: input.timeoutMs,
    });
    if (existing.ok) {
      const published =
        existing.problem.published_version ?? existing.problem.version ?? 1;
      return {
        ...existing.problem,
        published_version: published,
        version: existing.problem.version ?? published,
      };
    }
  }
  if (!ok || !payload) {
    throw new Error(hostErrorMessage(payload, status, "flowcfg publish problem"));
  }
  return catalogProblemFromPayload(payload, problemId);
}

export async function patchFlowcfgProblem(input: {
  problemId: string;
  visibility?: FlowcfgAuthoredVisibility;
  source?: string;
  external_ref?: string;
  apiKey?: string | null;
  timeoutMs?: number;
}): Promise<FlowcfgCatalogProblem> {
  const problemId = optionalText(input.problemId);
  if (!problemId) throw new Error("problem id is required");
  const body: Record<string, unknown> = {};
  if (input.visibility) body.visibility = input.visibility;
  const source = optionalText(input.source);
  if (source) body.source = source;
  const externalRef = optionalText(input.external_ref);
  if (externalRef) body.external_ref = externalRef;
  const { ok, status, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(problemId)}`,
    {
      method: "PATCH",
      body,
      apiKey: input.apiKey,
      timeoutMs: input.timeoutMs,
      label: "flowcfg patch problem",
    },
  );
  if (!ok || !payload) {
    throw new Error(hostErrorMessage(payload, status, "flowcfg patch problem"));
  }
  return catalogProblemFromPayload(payload, problemId);
}

export type FlowcfgProblemVersionSummary = {
  version: number;
  title?: string;
  published_at?: number | string | null;
  is_correction?: boolean;
  content_hash?: string | null;
};

export async function listFlowcfgProblemVersions(
  problemId: string,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<FlowcfgProblemVersionSummary[]> {
  const id = optionalText(problemId);
  if (!id) return [];
  const { ok, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(id)}/versions`,
    {
      method: "GET",
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
      label: "flowcfg problem versions",
    },
  );
  if (!ok || !payload) return [];
  const rows = Array.isArray(payload.versions) ? payload.versions : [];
  const versions: FlowcfgProblemVersionSummary[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const rec = row as Record<string, unknown>;
    const version = Number(rec.version);
    if (!Number.isInteger(version) || version < 1) continue;
    versions.push({
      version,
      title: optionalText(rec.title),
      published_at:
        typeof rec.published_at === "number" && Number.isFinite(rec.published_at)
          ? rec.published_at
          : typeof rec.published_at === "string"
            ? rec.published_at
            : null,
      is_correction: rec.is_correction === true,
      content_hash: optionalText(rec.content_hash) ?? null,
    });
  }
  return versions;
}

export async function getFlowcfgProblemVersion(
  problemId: string,
  version: number,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<
  { ok: true; problem: FlowcfgCatalogProblem } | { ok: false; status: number; payload: unknown }
> {
  const id = optionalText(problemId);
  if (!id || !Number.isInteger(version) || version < 1) {
    return { ok: false, status: 400, payload: { error: { message: "version is required" } } };
  }
  const { ok, status, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(id)}/versions/${version}`,
    {
      method: "GET",
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
      label: "flowcfg problem version",
    },
  );
  if (!ok || !payload) return { ok: false, status, payload };
  return { ok: true, problem: catalogProblemFromPayload({ ...payload, version }, id) };
}

export async function postFlowcfgReferenceEmbedding(input: {
  problemId: string;
  raw: FlowEmbeddingRaw | unknown;
  title?: string;
  apiKey?: string | null;
  timeoutMs?: number;
}): Promise<FlowcfgCatalogProblem> {
  const problemId = optionalText(input.problemId);
  if (!problemId) throw new Error("problem id is required");
  const body: Record<string, unknown> = { raw: flowcfgEmbedRawBody(asRaw(input.raw)) };
  const title = optionalText(input.title);
  if (title) body.title = title;
  const { ok, status, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(problemId)}/reference-embeddings`,
    {
      method: "POST",
      body,
      apiKey: input.apiKey,
      timeoutMs: input.timeoutMs,
      label: "flowcfg reference embeddings",
    },
  );
  if (!ok || !payload) {
    throw new Error(hostErrorMessage(payload, status, "flowcfg reference embeddings"));
  }
  return catalogProblemFromPayload(payload, problemId);
}

export async function getFlowcfgProblemUncertaintyTree(
  problemId: string,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<
  | { ok: true; tree: FlowcfgProblemUncertaintyTree }
  | { ok: false; status: number; payload: unknown }
> {
  const id = optionalText(problemId);
  if (!id) return { ok: false, status: 400, payload: { error: { message: "problem id is required" } } };
  const { ok, status, payload } = await hostJson(
    `${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(id)}/uncertainty-tree`,
    {
      method: "GET",
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
      label: "flowcfg uncertainty tree",
    },
  );
  if (!ok || !payload) return { ok: false, status, payload };
  const treeId = optionalText(payload.id) ?? `tree_${id}`;
  const source = payload.tree_source === "professor" ? "professor" : "generated";
  return {
    ok: true,
    tree: {
      id: treeId,
      problem_id: optionalText(payload.problem_id) ?? id,
      tree_source: source,
      tree: payload.tree ?? payload.model ?? payload,
      host_response: payload,
    },
  };
}

export async function listFlowcfgPublishedCatalogProblems(
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<Array<FlowcfgCatalogProblem & { labelled_count: number }>> {
  const { ok, payload } = await hostJson(FLOWCFG_CATALOG_PROBLEMS_PATH, {
    method: "GET",
    apiKey: options?.apiKey,
    timeoutMs: options?.timeoutMs,
    label: "flowcfg published catalog",
  });
  if (!ok || !payload) return [];
  const rows = Array.isArray(payload.problems) ? payload.problems : [];
  return rows
    .filter((row): row is Record<string, unknown> => !!row && typeof row === "object" && !Array.isArray(row))
    .map((row) => ({
      ...catalogProblemFromPayload(row),
      labelled_count: labelledCountFromDataset(row.dataset),
    }))
    .filter((row) => row.id);
}

export async function getFlowcfgCatalogDataset(
  problemId: string,
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<
  { ok: true; dataset: FlowcfgCatalogDatasetPage } | { ok: false; status: number; payload: unknown }
> {
  const id = optionalText(problemId);
  if (!id) return { ok: false, status: 400, payload: { error: { message: "problem id is required" } } };
  const { ok, status, payload } = await hostJson(
    `${FLOWCFG_CATALOG_PROBLEMS_PATH}/${encodeURIComponent(id)}/dataset`,
    {
      method: "GET",
      apiKey: options?.apiKey,
      timeoutMs: options?.timeoutMs,
      label: "flowcfg catalog dataset",
    },
  );
  if (!ok || !payload) return { ok: false, status, payload };
  const records = Array.isArray(payload.records) ? payload.records : [];
  const total = Number(payload.total);
  return {
    ok: true,
    dataset: {
      problem_id: optionalText(payload.problem_id) ?? id,
      total: Number.isFinite(total) ? Math.max(0, Math.round(total)) : records.length,
      records,
      host_response: payload,
    },
  };
}

export async function listReadyFlowcfgCatalogProblems(
  options?: { apiKey?: string | null; timeoutMs?: number },
): Promise<FlowcfgReadyCatalogProblem[]> {
  if (!flowcfgEmbeddingsConfigured() && !optionalText(options?.apiKey)) return [];
  try {
    const [published, problems] = await Promise.all([
      listFlowcfgPublishedCatalogProblems(options),
      listFlowcfgProblems(options),
    ]);
    const byKey = new Map<string, FlowcfgCatalogProblem>();
    for (const row of problems) {
      byKey.set(row.id, row);
      if (row.slug) byKey.set(row.slug, row);
    }
    const ready: FlowcfgReadyCatalogProblem[] = [];
    for (const row of published) {
      if (row.labelled_count <= 0) continue;
      const matched = byKey.get(row.id) || (row.slug ? byKey.get(row.slug) : undefined) || row;
      const referenceCount = matched.reference_count ?? matched.references.length;
      if (referenceCount <= 0) continue;
      ready.push({
        id: row.id,
        slug: row.slug ?? matched.slug,
        title: row.title || matched.title || row.id,
        statement: row.statement || matched.statement || "",
        tags: matched.tags.length ? matched.tags : row.tags,
        version: matched.published_version ?? matched.version ?? row.version,
        visibility: matched.visibility ?? row.visibility,
        starting_canvas: matched.starting_canvas ?? row.starting_canvas,
        reference_count: referenceCount,
        labelled_count: row.labelled_count,
        has_tree: true,
      });
    }
    return ready;
  } catch {
    return [];
  }
}

export type FlowcfgProblemDistanceRequest = {
  problemId: string;
  model: string;
  raw: FlowEmbeddingRaw;
  /** Optional; the host ignores a client tree and returns its own tree mismatch. */
  uncertainty_tree?: unknown;
  embedding?: number[];
  version?: number | null;
  apiKey?: string | null;
  timeoutMs?: number;
};

export type FlowcfgProblemDistanceOk = {
  ok: true;
  status: number;
  result: Record<string, unknown>;
  request: Record<string, unknown>;
};

export type FlowcfgProblemDistanceFail = {
  ok: false;
  status: number;
  unavailable: boolean;
  payload: unknown;
  request: Record<string, unknown>;
};

/** POST /v1/problems/{id}/distance. Stores the host JSON; does not compute distance. */
export async function postFlowcfgProblemDistance(
  input: FlowcfgProblemDistanceRequest,
): Promise<FlowcfgProblemDistanceOk | FlowcfgProblemDistanceFail> {
  const problemId = optionalText(input.problemId);
  const raw = asRaw(input.raw);
  const { origin, key } = requireHost(input);
  const timeoutMs = Number(input.timeoutMs);
  const body: Record<string, unknown> = {
    model: input.model,
    pow_catalog_version: POW_CATALOG_VERSION,
    pow_catalog_revision: POW_CATALOG_REVISION,
    raw: embedRequestBody(raw),
  };
  if (input.uncertainty_tree != null) body.uncertainty_tree = input.uncertainty_tree;
  if (Array.isArray(input.embedding)) body.embedding = input.embedding;
  if (input.version != null && Number.isInteger(input.version) && input.version > 0) {
    body.version = input.version;
  }
  const request = { path: `${FLOWCFG_PROBLEMS_PATH}/${problemId || ""}/distance`, body };
  if (!problemId) {
    return { ok: false, status: 400, unavailable: true, payload: { error: { message: "problem id is required" } }, request };
  }
  const postDistance = async (payloadBody: Record<string, unknown>) => {
    const response = await fetch(
      `${origin}${FLOWCFG_PROBLEMS_PATH}/${encodeURIComponent(problemId)}/distance`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payloadBody),
        ...(Number.isFinite(timeoutMs) && timeoutMs > 0
          ? { signal: AbortSignal.timeout(timeoutMs) }
          : {}),
      },
    ).catch((error) => {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error(`flowcfg problem distance: timed out after ${timeoutMs}ms`);
      }
      throw error;
    });
    const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    return { response, payload };
  };
  let { response, payload } = await postDistance(body);
  if (
    (!response.ok || !payload) &&
    body.version != null &&
    hostRejectsUnknownField(response.status)
  ) {
    const retryBody = { ...body };
    delete retryBody.version;
    ({ response, payload } = await postDistance(retryBody));
  }
  if (!response.ok || !payload) {
    return {
      ok: false,
      status: response.status,
      unavailable: response.status === 404 || response.status === 405 || response.status === 501,
      payload,
      request,
    };
  }
  return { ok: true, status: response.status, result: payload, request };
}
