/**
 * Deterministic stand-in for the simulation host jobs API
 * (POST /simulate/jobs, GET /simulate/jobs/{id}). Same strategy and index give
 * the same walk; different strategies differ. Jobs complete on first poll.
 */

import { createHash } from "node:crypto";
import type { FlowPowRow } from "@/lib/flow-embedding";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import type {
  SimulationJobRequest,
  SimulationJobSample,
  SimulationJobStatus,
} from "@/lib/flowcfg-simulate-api";
import { explorationStrategyById } from "@/lib/regions/region-simulation";
import { aiUseCatalogById } from "@/lib/regions/region-simulation-ai-use-catalog";

type StubJob = { request: SimulationJobRequest; samples: SimulationJobSample[] | null };

const jobs = new Map<string, StubJob>();
const byKey = new Map<string, string>();
export const simulationHostCalls: Array<{ op: "create" | "get"; body?: SimulationJobRequest; id?: string }> = [];
let failNextGets = 0;

export function resetSimulationHostStub(): void {
  jobs.clear();
  byKey.clear();
  simulationHostCalls.length = 0;
  failNextGets = 0;
}

export function failNextSimulationHostPolls(count: number): void {
  failNextGets = count;
}

function digest(text: string): number[] {
  return [...createHash("sha256").update(text).digest()].map((byte) => byte / 255);
}

function stubModel(problem: string): SessionBranchModel {
  const ids = ["root", "a", "b", "c"];
  return {
    chapterTitle: problem,
    rootId: "root",
    focusId: "root",
    step: 0,
    boardNotes: [],
    branches: ids.map((id, depth) => ({
      id,
      parentId: id === "root" ? null : "root",
      title: id,
      question: `${problem} (${id})`,
      territory: id,
      observation: id,
      depth: id === "root" ? 0 : Math.min(depth, 1),
      status: "open",
      edges: [],
    })) as SessionBranchModel["branches"],
  };
}

function walkSample(input: {
  group: { id: string; name: string; instructions: string };
  flow: SimulationJobRequest["flows"][number];
  index: number;
}): SimulationJobSample {
  const problems = Array.isArray(input.flow.problems) ? input.flow.problems : [];
  const problem = problems[input.index % Math.max(1, problems.length)] || input.flow.name;
  const seed = `${input.group.id}:${input.flow.id}:${input.index}`;
  const bytes = digest(seed);
  const model = input.flow.referenceModel ?? stubModel(problem);
  const ids = (Array.isArray(model.branches) ? model.branches : []).map((branch) => branch.id);
  const sequence = bytes.slice(0, 6).map((value) => ids[Math.floor(value * ids.length) % ids.length]!);
  const pow: FlowPowRow[] = sequence.map((branchId, step) => ({
    type: "tool_call",
    tool_name: "simulated",
    tool_action: "step",
    timestamp_ms: 1_000 + step * 500,
    payload: branchId,
    metadata: {
      simulated: true,
      strategyId: input.group.id,
      strategyName: input.group.name,
      seed,
      instructions: input.group.instructions,
    },
  }));
  return {
    run_id: `sim_${input.group.id}_${input.index}_${seed.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24)}`.slice(0, 80),
    family: "exploration",
    group_id: input.group.id,
    group_name: input.group.name,
    flow_id: input.flow.id,
    identity: `Simulated · ${input.group.name}`,
    link_label: null,
    model,
    sequence,
    pow,
    cost_usd: 0,
    embedding: { embedding_model_id: "flowcfg-v2.1-learned-d96", vector: digest(`v:${seed}`).slice(0, 96) },
  };
}

function runJob(request: SimulationJobRequest): SimulationJobSample[] {
  const out: SimulationJobSample[] = [];
  for (const strategy of request.strategies) {
    const builtIn = explorationStrategyById(strategy.id);
    const group = {
      id: strategy.id,
      name: builtIn?.name || strategy.name || strategy.id,
      instructions: builtIn?.instructions || strategy.instructions || strategy.id,
    };
    const start = request.startIndexByStrategy?.[strategy.id] ?? 0;
    for (let offset = 0; offset < request.samplesPerStrategy; offset += 1) {
      const flow = request.flows[offset % request.flows.length]!;
      out.push(walkSample({ group, flow, index: start + offset }));
    }
  }
  const flow = request.flows[0];
  for (const catalogId of request.aiUse?.catalogIds ?? []) {
    if (!flow) break;
    const catalog = aiUseCatalogById(catalogId);
    for (let index = 0; index < (request.aiUse?.samplesPerAiUse ?? 0); index += 1) {
      const seed = `${catalogId}:${flow.id}:${index}`;
      out.push({
        run_id: `aiusim_${catalogId}_${index}_${seed.replace(/[^a-z0-9._-]/gi, "").slice(0, 24)}`,
        family: "ai_use",
        group_id: catalogId,
        group_name: catalog?.displayName || catalogId,
        flow_id: flow.id,
        identity: `AI · ${catalog?.displayName || catalogId}`,
        link_label: "ai-use",
        model: flow.referenceModel ?? stubModel((Array.isArray(flow.problems) ? flow.problems[0] : "") || flow.name),
        sequence: ["root"],
        pow: [{ type: "tool_call", tool_name: "ai_use", tool_action: "board_done", timestamp_ms: 1_000, payload: "done", metadata: { simulated: true, catalogId, seed } }],
        cost_usd: 0.01,
        embedding: { embedding_model_id: "flowcfg-v2.1-learned-d96", vector: digest(`ai:${seed}`).slice(0, 96) },
      });
    }
  }
  return out;
}

export async function createSimulationJob(request: SimulationJobRequest): Promise<{ id: string; duplicate: boolean }> {
  simulationHostCalls.push({ op: "create", body: JSON.parse(JSON.stringify(request)) as SimulationJobRequest });
  const existing = byKey.get(request.idempotencyKey);
  if (existing) return { id: existing, duplicate: true };
  const id = `wrun_stub${String(jobs.size + 1).padStart(6, "0")}`;
  jobs.set(id, { request, samples: null });
  byKey.set(request.idempotencyKey, id);
  return { id, duplicate: false };
}

export async function getSimulationJob(
  id: string,
  page: { cursor: number; limit: number },
): Promise<SimulationJobStatus> {
  simulationHostCalls.push({ op: "get", id });
  if (failNextGets > 0) {
    failNextGets -= 1;
    throw new Error("simulation host HTTP 503");
  }
  const job = jobs.get(id);
  if (!job) throw new Error("Job not found.");
  if (!job.samples) job.samples = runJob(job.request);
  const samples = job.samples.slice(page.cursor, page.cursor + page.limit);
  const next = page.cursor + samples.length;
  const groups = [
    ...job.request.strategies.map((row) => ({ group_id: row.id, family: "exploration" as const })),
    ...(job.request.aiUse?.catalogIds ?? []).map((id) => ({ group_id: id, family: "ai_use" as const })),
  ].map((group) => {
    const rows = job.samples!.filter((row) => row.group_id === group.group_id);
    return { ...group, name: group.group_id, done: rows.length, failed: 0, total: rows.length, cost_usd: rows.reduce((sum, row) => sum + row.cost_usd, 0) };
  });
  const spend = groups.reduce((sum, row) => sum + row.cost_usd, 0);
  return {
    id,
    status: "completed",
    progress: { groups, done: job.samples.length, total: job.samples.length, samples_written: job.samples.length, spend_usd: spend, max_usd: 5, capped: false },
    samples,
    next_cursor: next,
    has_more: next < job.samples.length,
    result: { sample_count: job.samples.length, centroids: [] },
    error: null,
  };
}
