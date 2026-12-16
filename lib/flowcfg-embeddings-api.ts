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
  parseFlowEmbeddingChannelVectors,
  type FlowEmbeddingChannelVectors,
  type FlowEmbeddingPathModelId,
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

function embedRequestBody(raw: FlowEmbeddingRaw) {
  return {
    genModel: raw.genModel,
    projectedPolicy: raw.projectedPolicy,
    pow: raw.pow,
  };
}

export type RequestFlowcfgEmbeddingsOptions = {
  /** Org `emb_` key when present. Falls back to `FLOWCFG_EMBEDDINGS_API_KEY`. */
  apiKey?: string | null;
  /** Path model to request. Omit so the host reports the live learned id. */
  model?: FlowEmbeddingPathModelId;
  /** Abort the host request after this many milliseconds. */
  timeoutMs?: number;
};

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
