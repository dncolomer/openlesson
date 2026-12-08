/**
 * HTTP client for simulation jobs on the private flowcfg host.
 * One POST starts the whole job; GET polls status, progress and finished samples.
 * The simulation itself (walks, AI-use rounds, spend) runs on the host.
 */

import type { FlowPowRow } from "@/lib/flow-embedding";
import { POW_CATALOG_VERSION, PowCatalogRejectedError } from "@/lib/pow-catalog";
import type { SessionBranchModel } from "@/lib/session-branch-model";

export { POW_CATALOG_VERSION } from "@/lib/pow-catalog";

export type SimulationJobStrategy = { id: string; name?: string; instructions?: string };

export type SimulationJobRequest = {
  idempotencyKey: string;
  label: string;
  flows: Array<{ id: string; name: string; problems: readonly string[]; referenceModel?: SessionBranchModel | null }>;
  strategies: SimulationJobStrategy[];
  samplesPerStrategy: number;
  startIndexByStrategy?: Record<string, number>;
  aiUse?: { catalogIds: readonly string[]; samplesPerAiUse: number } | null;
  includeHumanData: boolean;
};

export type SimulationJobSample = {
  run_id: string;
  family: "exploration" | "ai_use";
  group_id: string;
  group_name: string;
  flow_id: string;
  identity: string;
  link_label: string | null;
  model: SessionBranchModel;
  sequence: string[];
  pow: FlowPowRow[];
  cost_usd: number;
  embedding: { embedding_model_id: string; vector: number[] };
};

export type SimulationJobGroupProgress = {
  group_id: string;
  family: "exploration" | "ai_use";
  name: string;
  done: number;
  failed: number;
  total: number;
  cost_usd: number;
};

export type SimulationJobProgress = {
  groups: SimulationJobGroupProgress[];
  done: number;
  total: number;
  samples_written: number;
  spend_usd: number;
  max_usd: number;
  capped: boolean;
};

export type SimulationJobStatus = {
  id: string;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  progress: SimulationJobProgress | null;
  samples: SimulationJobSample[];
  next_cursor: number;
  has_more: boolean;
  result: Record<string, unknown> | null;
  error: { code: string; message: string } | null;
};

function baseUrl(): string {
  return String(process.env.FLOWCFG_EMBEDDINGS_BASE_URL || "").replace(/\/+$/, "");
}

function hostKey(): string {
  return String(process.env.FLOWCFG_EMBEDDINGS_API_KEY || "");
}

async function call<T>(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<T> {
  const origin = baseUrl();
  const key = hostKey();
  if (!origin || !key) {
    throw new Error("FLOWCFG_EMBEDDINGS_BASE_URL and FLOWCFG_EMBEDDINGS_API_KEY are required");
  }
  const response = await fetch(`${origin}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const payload = (await response.json().catch(() => null)) as
    | (Record<string, unknown> & { error?: { message?: unknown } })
    | null;
  if (!response.ok || !payload) {
    const message =
      payload && typeof payload.error?.message === "string"
        ? payload.error.message
        : `simulation host HTTP ${response.status}`;
    if (response.status === 422) {
      console.error(
        `[flowcfg-simulate] PoW catalog refused (HTTP 422) catalog=${POW_CATALOG_VERSION}: ${message}`,
      );
      throw new PowCatalogRejectedError(message);
    }
    throw new Error(message);
  }
  return payload as T;
}

export async function createSimulationJob(input: SimulationJobRequest): Promise<{ id: string; duplicate: boolean }> {
  const payload = await call<{ id?: unknown; duplicate?: unknown }>("/simulate/jobs", {
    method: "POST",
    body: {
      idempotency_key: input.idempotencyKey,
      pow_catalog_version: POW_CATALOG_VERSION,
      label: input.label,
      flows: (Array.isArray(input.flows) ? input.flows : []).map((flow) => ({
        id: flow.id,
        name: flow.name,
        problems: Array.isArray(flow.problems) ? [...flow.problems] : [],
        reference_model: flow.referenceModel ?? undefined,
      })),
      strategies: Array.isArray(input.strategies) ? input.strategies : [],
      samples_per_strategy: input.samplesPerStrategy,
      start_index_by_strategy: input.startIndexByStrategy ?? undefined,
      ai_use: input.aiUse
        ? { catalog_ids: input.aiUse.catalogIds, samples_per_ai_use: input.aiUse.samplesPerAiUse }
        : undefined,
      include_human_data: input.includeHumanData,
    },
  });
  const id = typeof payload.id === "string" ? payload.id.trim() : "";
  if (!id) throw new Error("simulation host returned no job id");
  return { id, duplicate: payload.duplicate === true };
}

export async function getSimulationJob(
  id: string,
  page: { cursor: number; limit: number },
): Promise<SimulationJobStatus> {
  const params = new URLSearchParams({
    cursor: String(Math.max(0, Math.floor(page.cursor))),
    limit: String(Math.max(0, Math.floor(page.limit))),
  });
  const payload = await call<SimulationJobStatus>(
    `/simulate/jobs/${encodeURIComponent(id)}?${params.toString()}`,
    { method: "GET" },
  );
  return {
    ...payload,
    samples: Array.isArray(payload.samples) ? payload.samples : [],
    next_cursor: Number(payload.next_cursor) || 0,
    has_more: payload.has_more === true,
  };
}
