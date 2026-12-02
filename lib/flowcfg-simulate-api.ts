/**
 * HTTP client for simulation work on the private flowcfg host.
 * POST /simulate/step runs one exploration walk or one AI-use tool round per call.
 * The simulation code itself lives in the host repository.
 */

import type { FlowPowRow } from "@/lib/flow-embedding";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import type { RegionSimulationSamplePlan } from "@/lib/regions/region-simulation";

export type SimulationWalkResult = {
  model: SessionBranchModel;
  sequence: string[];
  pow: FlowPowRow[];
  vector: number[];
};

export type SimulationAiRoundResult<Checkpoint> = {
  checkpoint: Checkpoint;
  done: boolean;
  failed: string | null;
  costUsd: number;
  model: SessionBranchModel;
};

function baseUrl(): string {
  return String(process.env.FLOWCFG_EMBEDDINGS_BASE_URL || "").replace(/\/+$/, "");
}

function hostKey(): string {
  return String(process.env.FLOWCFG_EMBEDDINGS_API_KEY || "");
}

async function postStep<T>(body: Record<string, unknown>, apiKey?: string | null): Promise<T> {
  const origin = baseUrl();
  const key = String(apiKey || "").trim() || hostKey();
  if (!origin || !key) {
    throw new Error("FLOWCFG_EMBEDDINGS_BASE_URL and FLOWCFG_EMBEDDINGS_API_KEY are required");
  }
  const response = await fetch(`${origin}/simulate/step`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as
    | (Record<string, unknown> & { error?: { message?: unknown } })
    | null;
  if (!response.ok || !payload) {
    const message =
      payload && typeof payload.error?.message === "string"
        ? payload.error.message
        : `simulation host HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export async function simulateExplorationWalk(input: {
  plan: RegionSimulationSamplePlan;
  /** Strategies for this job; the host resolves built-ins by id and reuses custom ones as sent. */
  strategies?: readonly unknown[];
  referenceModel?: SessionBranchModel | null;
}): Promise<SimulationWalkResult> {
  return postStep<SimulationWalkResult>({
    op: "walk",
    plan: input.plan,
    strategies: input.strategies,
    referenceModel: input.referenceModel ?? undefined,
  });
}

export async function simulateAiUseRound<Checkpoint>(input: {
  catalogId: string;
  runId: string;
  problem: string;
  seed: string;
  planCursor: number;
  sampleIndex: number;
  checkpoint: Checkpoint | null;
  referenceModel?: SessionBranchModel | null;
  /** The organization's own OpenRouter key; used for this call only. */
  openRouterApiKey: string;
}): Promise<SimulationAiRoundResult<Checkpoint>> {
  return postStep<SimulationAiRoundResult<Checkpoint>>({
    op: "ai-round",
    catalogId: input.catalogId,
    runId: input.runId,
    problem: input.problem,
    seed: input.seed,
    planCursor: input.planCursor,
    sampleIndex: input.sampleIndex,
    checkpoint: input.checkpoint ?? undefined,
    referenceModel: input.referenceModel ?? undefined,
    apiKey: input.openRouterApiKey,
  });
}
