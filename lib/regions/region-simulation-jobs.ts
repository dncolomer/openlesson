/**
 * Durable region-simulation jobs. The simulation itself runs on the private
 * simulation host as one job (POST /simulate/jobs); each tick here polls it
 * (GET /simulate/jobs/{id}), stores the finished samples and refreshes clusters.
 * 55s lease per tick. Never sleeps.
 */

import { randomUUID } from "node:crypto";
import type { FlowKind } from "@/lib/flow-embedding";
import { studentSessionModelFromAuthorSeed } from "@/lib/author-unsys-model";
import { hydrateSessionBranchModel, type SessionBranchModel } from "@/lib/session-branch-model";
import { ensureProtocolAnswersModelSeed } from "@/lib/protocols/ensure-answers-model-seed";
import { productFlowEmbeddingKind, type ProductFlowKind } from "@/lib/product-flow";
import {
  aiUseIdentityLabel,
  clampSamplesPerStrategy,
  emptySimulationProgress,
  isBuiltInExplorationStrategyId,
  simulatedIdentityLabel,
  type ExplorationStrategy,
  type RegionSimulationProgress,
} from "@/lib/regions/region-simulation";
import {
  aiUseCatalogById,
  clampSamplesPerAiUse,
  parseAiUseCatalogIds,
} from "@/lib/regions/region-simulation-ai-use-catalog";
import {
  regionSimulationAiUseEnabled,
  regionSimulationJobsEnabled,
} from "@/lib/regions/region-simulation-flags";
import {
  createSimulationJob,
  getSimulationJob,
  type SimulationJobSample,
  type SimulationJobStatus,
  type SimulationJobStrategy,
} from "@/lib/flowcfg-simulate-api";
import { persistRegionSimulationSample } from "@/lib/regions/region-simulation-persist";
import {
  problemsForSimulationFlow,
  refreshSimulationFamilyClusters,
  type RegionSimulationFlowInput,
} from "@/lib/regions/region-simulation-run";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/** Pointer to the job on the simulation host, stored in the job's checkpoint column. */
export type SimulationHostJobState = {
  host_job_id: string | null;
  /** Finished host samples already stored here (the next GET cursor). */
  cursor: number;
  /** Consecutive failed ticks; the job fails after REGION_SIM_MAX_TICK_FAILURES. */
  failures?: number;
};

export const REGION_SIM_LEASE_MS = 65_000;
export const REGION_SIM_TICK_MAX_DURATION = 60;
export const REGION_SIM_CRON_JOB_CAP = 10;
export const REGION_SIM_CRON_DEADLINE_MS = 45_000;
/** Time budget inside one tick for storing host samples. */
export const REGION_SIM_TICK_PERSIST_BUDGET_MS = 35_000;
export const REGION_SIM_HOST_PAGE = 25;
export const REGION_SIM_MAX_TICK_FAILURES = 5;

export type RegionSimulationFamily = "exploration" | "ai_use";

export type RegionSimulationFollowUp = {
  family: "ai_use";
  catalogIds: string[];
  samplesPerAiUse: number;
};

export type RegionSimulationJobPlan = {
  family: RegionSimulationFamily;
  name: string;
  kind: ProductFlowKind;
  flows: RegionSimulationFlowInput[];
  strategies: ExplorationStrategy[];
  samplesPerStrategy: number;
  includeHumanData: boolean;
  catalogIds: string[];
  samplesPerAiUse: number;
  organizationId?: string | null;
  followUp?: RegionSimulationFollowUp | null;
  /** Existing samples per strategy, so added samples get new run ids instead of replacing. */
  startIndexByStrategy?: Record<string, number>;
  /** Samples this job asks the host for. */
  total?: number;
  /** Older rows planned their samples locally; only the count is read now. */
  items?: unknown[];
};

export type RegionSimulationJobRow = {
  id: string;
  owner_user_id: string;
  region_id: string | null;
  product: string;
  status: "queued" | "running" | "done" | "failed";
  family: RegionSimulationFamily;
  follow_up_job_id: string | null;
  plan: RegionSimulationJobPlan;
  plan_cursor: number;
  checkpoint: SimulationHostJobState | null;
  lease_owner: string | null;
  lease_until: string | null;
  progress: RegionSimulationProgress[];
  result: Record<string, unknown> | null;
  cost_usd: number;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type TickResult = {
  job: RegionSimulationJobRow;
  shouldContinue: boolean;
  followUpJobId: string | null;
};

const memoryJobs = new Map<string, RegionSimulationJobRow>();

const supabaseConfigured = isSupabaseAdminConfigured;

function nowIso(): string {
  return new Date().toISOString();
}

function leaseUntilIso(): string {
  return new Date(Date.now() + REGION_SIM_LEASE_MS).toISOString();
}

function leaseExpired(job: RegionSimulationJobRow): boolean {
  if (!job.lease_until) return true;
  return new Date(job.lease_until).getTime() < Date.now();
}

export function resetRegionSimulationJobsForTests(): void {
  memoryJobs.clear();
}

export function listMemoryRegionSimulationJobs(): RegionSimulationJobRow[] {
  return [...memoryJobs.values()];
}

function flowKindFor(kind: ProductFlowKind): FlowKind {
  return productFlowEmbeddingKind(kind);
}

export function regionSimulationPlanTotal(plan: RegionSimulationJobPlan): number {
  if (typeof plan.total === "number" && Number.isFinite(plan.total)) return plan.total;
  return Array.isArray(plan.items) ? plan.items.length : 0;
}

function progressForPlan(plan: RegionSimulationJobPlan): RegionSimulationProgress[] {
  if (plan.family === "ai_use") {
    const catalogIds = Array.isArray(plan.catalogIds) ? plan.catalogIds : [];
    return catalogIds.map((id) => {
      const row = aiUseCatalogById(id);
      return {
        strategyId: id,
        strategyName: row?.displayName || id,
        done: 0,
        total: plan.samplesPerAiUse,
        family: "ai_use" as const,
      };
    });
  }
  const strategies = Array.isArray(plan.strategies) ? plan.strategies : [];
  return emptySimulationProgress(strategies, plan.samplesPerStrategy).map((row) => ({
    ...row,
    family: "exploration" as const,
  }));
}

/** Host progress wins when present; otherwise keep the planned rows. */
function progressFromHost(
  plan: RegionSimulationJobPlan,
  current: RegionSimulationProgress[],
  host: SimulationJobStatus["progress"],
): RegionSimulationProgress[] {
  const base = current.length ? current : progressForPlan(plan);
  if (!host || !Array.isArray(host.groups)) return base;
  return base.map((row) => {
    const match = host.groups.find((group) => group.group_id === row.strategyId);
    if (!match) return row;
    return { ...row, done: Math.min(row.total, Math.max(row.done, Number(match.done) || 0)) };
  });
}

function hostState(job: RegionSimulationJobRow): SimulationHostJobState {
  const raw = job.checkpoint as Partial<SimulationHostJobState> | null;
  const id = raw && typeof raw.host_job_id === "string" ? raw.host_job_id.trim() : "";
  return {
    host_job_id: id || null,
    cursor: Math.max(0, Math.floor(Number(raw?.cursor) || 0)),
    failures: Math.max(0, Math.floor(Number(raw?.failures) || 0)),
  };
}

/** Built-ins go by id; custom strategies carry their prompt so the host can run them. */
function hostStrategies(strategies: readonly ExplorationStrategy[] | null | undefined): SimulationJobStrategy[] {
  return (Array.isArray(strategies) ? strategies : []).map((row) =>
    isBuiltInExplorationStrategyId(row.id)
      ? { id: row.id }
      : { id: row.id, name: row.name, instructions: row.instructions },
  );
}

function fallbackSimulationTree(title: string): SessionBranchModel {
  const name = String(title || "Problem").trim() || "Problem";
  return {
    chapterTitle: name,
    rootId: "root",
    focusId: "root",
    step: 0,
    boardNotes: [],
    branches: [
      {
        id: "root",
        parentId: null,
        title: name,
        question: name,
        territory: name,
        observation: name,
        depth: 0,
        status: "open",
        edges: [{ toId: "c1", price: 12 }],
      },
      {
        id: "c1",
        parentId: "root",
        title: name,
        question: name,
        territory: name,
        observation: name,
        depth: 1,
        status: "open",
        edges: [],
      },
    ],
  };
}

export function regionSimulationReferenceModel(
  seed: unknown,
  fallbackTitle?: string,
): SessionBranchModel {
  try {
    const fromSeed =
      studentSessionModelFromAuthorSeed(seed) ?? hydrateSessionBranchModel(seed);
    if (fromSeed && Array.isArray(fromSeed.branches) && fromSeed.branches.length) {
      return { ...fromSeed, focusId: fromSeed.rootId };
    }
  } catch {
    /* missing or incomplete seed */
  }
  return fallbackSimulationTree(fallbackTitle || "Problem");
}

function hasUsableSimulationSeed(seed: unknown): boolean {
  try {
    const model = studentSessionModelFromAuthorSeed(seed) ?? hydrateSessionBranchModel(seed);
    return Boolean(model && Array.isArray(model.branches) && model.branches.length);
  } catch {
    return false;
  }
}

export function regionSimulationHostJobRequest(job: RegionSimulationJobRow) {
  const plan = job.plan || ({} as RegionSimulationJobPlan);
  const flows = Array.isArray(plan.flows) ? plan.flows : [];
  return {
    idempotencyKey: job.id,
    label: plan.name,
    flows: flows.map((flow) => {
      const problems = problemsForSimulationFlow(flow);
      return {
        id: flow.id,
        name: flow.name,
        problems,
        referenceModel: regionSimulationReferenceModel(
          flow?.answersModelSeed,
          problems[0] || flow.name,
        ),
      };
    }),
    strategies: plan.family === "exploration" ? hostStrategies(plan.strategies) : [],
    samplesPerStrategy: plan.samplesPerStrategy,
    startIndexByStrategy: plan.startIndexByStrategy,
    aiUse:
      plan.family === "ai_use"
        ? {
            catalogIds: Array.isArray(plan.catalogIds) ? plan.catalogIds : [],
            samplesPerAiUse: plan.samplesPerAiUse,
          }
        : null,
    includeHumanData: plan.includeHumanData === true,
  };
}

async function writeJob(job: RegionSimulationJobRow): Promise<RegionSimulationJobRow> {
  job.updated_at = nowIso();
  if (!supabaseConfigured()) {
    memoryJobs.set(job.id, { ...job });
    return memoryJobs.get(job.id)!;
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("region_simulation_jobs")
    .upsert({
      id: job.id,
      owner_user_id: job.owner_user_id,
      region_id: job.region_id,
      product: job.product,
      status: job.status,
      family: job.family,
      follow_up_job_id: job.follow_up_job_id,
      plan: job.plan as unknown as Json,
      plan_cursor: job.plan_cursor,
      checkpoint: job.checkpoint as unknown as Json,
      lease_owner: job.lease_owner,
      lease_until: job.lease_until,
      progress: job.progress as unknown as Json,
      result: job.result as unknown as Json,
      cost_usd: job.cost_usd,
      error: job.error,
      created_at: job.created_at,
      updated_at: job.updated_at,
    })
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? (normalizeJob(data) ?? job) : job;
}

function normalizeJob(row: Record<string, unknown>): RegionSimulationJobRow | null {
  const id = String(row.id || "").trim();
  if (!id) return null;
  return {
    id,
    owner_user_id: String(row.owner_user_id || ""),
    region_id: row.region_id ? String(row.region_id) : null,
    product: String(row.product || "verification"),
    status: (row.status as RegionSimulationJobRow["status"]) || "queued",
    family: row.family === "ai_use" ? "ai_use" : "exploration",
    follow_up_job_id: row.follow_up_job_id ? String(row.follow_up_job_id) : null,
    plan: (row.plan || {}) as RegionSimulationJobPlan,
    plan_cursor: Number(row.plan_cursor) || 0,
    checkpoint: (row.checkpoint as SimulationHostJobState | null) || null,
    lease_owner: row.lease_owner ? String(row.lease_owner) : null,
    lease_until: row.lease_until ? String(row.lease_until) : null,
    progress: Array.isArray(row.progress) ? (row.progress as RegionSimulationProgress[]) : [],
    result: (row.result as Record<string, unknown> | null) || null,
    cost_usd: Number(row.cost_usd) || 0,
    error: row.error ? String(row.error) : null,
    created_at: String(row.created_at || nowIso()),
    updated_at: String(row.updated_at || nowIso()),
  };
}

export function jobMatchesOrganization(
  job: RegionSimulationJobRow,
  input: { userId: string; organizationId?: string | null },
): boolean {
  const requested = String(input.organizationId || "").trim();
  const jobOrg = String(job.plan?.organizationId || "").trim();
  if (requested && jobOrg && jobOrg === requested) return true;
  return job.owner_user_id === input.userId;
}

export async function getRegionSimulationJob(
  jobId: string,
  ownerUserId?: string,
): Promise<RegionSimulationJobRow | null> {
  const id = String(jobId || "").trim();
  if (!id) return null;
  if (!supabaseConfigured()) {
    const job = memoryJobs.get(id) || null;
    if (job && ownerUserId && job.owner_user_id !== ownerUserId) return null;
    if (job && job.status === "running" && leaseExpired(job)) {
      job.status = "queued";
      job.lease_owner = null;
      job.lease_until = null;
      memoryJobs.set(id, job);
    }
    return job ? { ...job } : null;
  }
  const supabase = createAdminClient();
  let query = supabase.from("region_simulation_jobs").select("*").eq("id", id);
  if (ownerUserId) query = query.eq("owner_user_id", ownerUserId);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  const job = data ? normalizeJob(data as Record<string, unknown>) : null;
  if (job && job.status === "running" && leaseExpired(job)) {
    job.status = "queued";
    job.lease_owner = null;
    job.lease_until = null;
    return writeJob(job);
  }
  return job;
}

async function acquireLease(jobId: string, owner: string): Promise<RegionSimulationJobRow | null> {
  const id = String(jobId || "").trim();
  if (!id) return null;
  if (!supabaseConfigured()) {
    // Synchronous check-and-set so concurrent memory ticks cannot both acquire the lease.
    const existing = memoryJobs.get(id);
    if (!existing) return null;
    if (!["queued", "running"].includes(existing.status)) return null;
    if (
      existing.lease_until &&
      !leaseExpired(existing) &&
      existing.lease_owner &&
      existing.lease_owner !== owner
    ) {
      return null;
    }
    existing.lease_owner = owner;
    existing.lease_until = leaseUntilIso();
    existing.status = "running";
    existing.updated_at = nowIso();
    memoryJobs.set(id, existing);
    return { ...existing };
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("acquire_region_simulation_job_lease", {
    p_job_id: id,
    p_lease_owner: owner,
    p_lease_ms: REGION_SIM_LEASE_MS,
  });
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (!rows.length) return null;
  return normalizeJob(rows[0] as Record<string, unknown>);
}

export async function enqueueRegionSimulation(input: {
  ownerUserId: string;
  organizationId?: string | null;
  family: RegionSimulationFamily;
  name: string;
  kind: ProductFlowKind;
  flows: readonly RegionSimulationFlowInput[];
  strategies?: readonly ExplorationStrategy[];
  samplesPerStrategy?: number;
  includeHumanData?: boolean;
  catalogIds?: readonly string[];
  samplesPerAiUse?: number;
  followUp?: RegionSimulationFollowUp | null;
  regionId?: string | null;
  startIndexByStrategy?: Record<string, number>;
}): Promise<RegionSimulationJobRow> {
  const ownerUserId = String(input.ownerUserId || "").trim();
  if (!ownerUserId) throw new Error("owner is required");
  const family = input.family;
  const normalizedFlows = (Array.isArray(input.flows) ? input.flows : []).map((flow) => ({
    ...flow,
    problems: problemsForSimulationFlow(flow),
  }));
  const flows =
    family === "ai_use" || (input.catalogIds?.length ?? 0) > 0
      ? normalizedFlows.slice(0, 1)
      : normalizedFlows;
  if (!flows.length) throw new Error("Select at least one flow");
  const strategies = [...(input.strategies || [])];
  if (family === "exploration" && !strategies.length) {
    throw new Error("Select at least one exploration strategy");
  }
  if (family === "ai_use" && !parseAiUseCatalogIds(input.catalogIds).length) {
    throw new Error("Select at least one AI-use model");
  }
  const catalogIds =
    family === "ai_use"
      ? parseAiUseCatalogIds(input.catalogIds)
      : parseAiUseCatalogIds(input.followUp?.catalogIds);
  const samplesPerAiUse = clampSamplesPerAiUse(input.samplesPerAiUse ?? input.followUp?.samplesPerAiUse);
  const samplesPerStrategy = clampSamplesPerStrategy(input.samplesPerStrategy ?? 12);
  const total =
    family === "ai_use" ? catalogIds.length * samplesPerAiUse : strategies.length * samplesPerStrategy;
  const plan: RegionSimulationJobPlan = {
    family,
    name: String(input.name || "").trim(),
    kind: input.kind,
    flows,
    strategies,
    samplesPerStrategy,
    includeHumanData: input.includeHumanData === true,
    catalogIds,
    samplesPerAiUse,
    organizationId: String(input.organizationId || "").trim() || null,
    followUp: family === "exploration" ? input.followUp || null : null,
    ...(input.startIndexByStrategy && Object.keys(input.startIndexByStrategy).length
      ? { startIndexByStrategy: { ...input.startIndexByStrategy } }
      : {}),
    total,
  };
  const job: RegionSimulationJobRow = {
    id: randomUUID(),
    owner_user_id: ownerUserId,
    region_id: input.regionId || null,
    product: input.kind,
    status: "queued",
    family,
    follow_up_job_id: null,
    plan,
    plan_cursor: 0,
    checkpoint: { host_job_id: null, cursor: 0 },
    lease_owner: null,
    lease_until: null,
    progress: progressForPlan(plan),
    result: null,
    cost_usd: 0,
    error: null,
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  return writeJob(job);
}

async function persistHostSample(job: RegionSimulationJobRow, sample: SimulationJobSample): Promise<void> {
  const planFlows = Array.isArray(job.plan.flows) ? job.plan.flows : [];
  const flowId = planFlows.some((row) => row.id === sample.flow_id)
    ? sample.flow_id
    : planFlows[0]?.id || sample.flow_id;
  if (sample.family === "ai_use") {
    const catalog = aiUseCatalogById(sample.group_id);
    await persistRegionSimulationSample({
      ownerUserId: job.owner_user_id,
      flowKind: flowKindFor(job.plan.kind),
      flowId,
      runId: sample.run_id,
      identity: aiUseIdentityLabel(catalog?.displayName || sample.group_name),
      linkLabel: "ai-use",
      family: "ai_use",
      model: hydrateSessionBranchModel(sample.model) ?? fallbackSimulationTree(sample.group_name),
      sequence: Array.isArray(sample.sequence) ? sample.sequence : [],
      pow: Array.isArray(sample.pow) ? sample.pow : [],
    });
    return;
  }
  const strategy = (Array.isArray(job.plan.strategies) ? job.plan.strategies : []).find(
    (row) => row.id === sample.group_id,
  );
  await persistRegionSimulationSample({
    ownerUserId: job.owner_user_id,
    flowKind: flowKindFor(job.plan.kind),
    flowId,
    runId: sample.run_id,
    identity: simulatedIdentityLabel(strategy?.name || sample.group_name),
    family: "exploration",
    model: hydrateSessionBranchModel(sample.model) ?? fallbackSimulationTree(sample.group_name),
    sequence: Array.isArray(sample.sequence) ? sample.sequence : [],
    pow: Array.isArray(sample.pow) ? sample.pow : [],
  });
}

export async function tickRegionSimulationJob(jobId: string): Promise<TickResult> {
  const owner = `tick:${randomUUID().slice(0, 8)}`;
  const acquired = await acquireLease(jobId, owner);
  if (!acquired) {
    const current = await getRegionSimulationJob(jobId);
    return {
      job: current || ({ id: jobId } as RegionSimulationJobRow),
      shouldContinue: false,
      followUpJobId: null,
    };
  }
  const job = acquired;
  try {
    const state = hostState(job);
    if (!state.host_job_id) {
      const planFlows = Array.isArray(job.plan.flows) ? job.plan.flows : [];
      for (const flow of planFlows) {
        if (hasUsableSimulationSeed(flow.answersModelSeed)) continue;
        const generated = await ensureProtocolAnswersModelSeed(flow.id);
        if (generated) flow.answersModelSeed = generated;
      }
      job.plan = { ...job.plan, flows: planFlows };
      // Idempotent on the host by our job id, so a lost response cannot start a second job.
      const created = await createSimulationJob(regionSimulationHostJobRequest(job));
      state.host_job_id = created.id;
      job.checkpoint = { ...state };
      await writeJob(job);
    }
    const hostJobId = state.host_job_id!;
    const startedAt = Date.now();
    let stored = 0;
    let status: SimulationJobStatus;
    for (;;) {
      status = await getSimulationJob(hostJobId, { cursor: state.cursor, limit: REGION_SIM_HOST_PAGE });
      for (const sample of status.samples) {
        await persistHostSample(job, sample);
        state.cursor += 1;
        stored += 1;
        if (Date.now() - startedAt >= REGION_SIM_TICK_PERSIST_BUDGET_MS) break;
      }
      job.checkpoint = { ...state };
      job.plan_cursor = state.cursor;
      if (!status.samples.length || state.cursor < status.next_cursor || !status.has_more) break;
      if (Date.now() - startedAt >= REGION_SIM_TICK_PERSIST_BUDGET_MS) break;
    }
    job.progress = progressFromHost(job.plan, job.progress, status.progress);
    if (status.progress && Number.isFinite(status.progress.spend_usd)) {
      job.cost_usd = Math.max(0, Number(status.progress.spend_usd) || 0);
    }
    if (stored > 0) await refreshAfterTick(job);
    state.failures = 0;
    job.checkpoint = { ...state };
    job.error = null;
    const drained = !status.has_more && state.cursor >= status.next_cursor;
    const terminal = status.status === "completed" || status.status === "failed" || status.status === "cancelled";
    const finished = terminal && drained;
    if (finished && status.status !== "completed") {
      job.status = "failed";
      job.error = status.error?.message || "Simulation job failed";
    } else if (finished && status.progress?.capped) {
      // Samples finished before the cap are kept; the rest were not run.
      job.status = "failed";
      job.error = "Simulation USD cap reached";
    } else {
      job.status = finished ? "done" : "running";
    }
    job.lease_owner = null;
    job.lease_until = null;
    let followUpJobId: string | null = null;
    if (finished && job.status === "done") followUpJobId = await maybeEnqueueFollowUp(job);
    await writeJob(job);
    return {
      job,
      shouldContinue: !finished,
      followUpJobId,
    };
  } catch (error) {
    // Host or network hiccup: release the lease and let the next tick retry.
    const state = hostState(job);
    const failures = (state.failures ?? 0) + 1;
    const giveUp = failures >= REGION_SIM_MAX_TICK_FAILURES;
    job.checkpoint = { ...state, failures };
    job.status = giveUp ? "failed" : "running";
    job.error = error instanceof Error ? error.message : "tick failed";
    job.lease_owner = null;
    job.lease_until = null;
    await writeJob(job);
    return { job, shouldContinue: !giveUp, followUpJobId: null };
  }
}

async function maybeEnqueueFollowUp(job: RegionSimulationJobRow): Promise<string | null> {
  if (job.follow_up_job_id) return job.follow_up_job_id;
  const follow = job.plan.followUp;
  if (!follow || follow.family !== "ai_use" || !follow.catalogIds?.length) return null;
  if (!regionSimulationAiUseEnabled()) return null;
  const next = await enqueueRegionSimulation({
    ownerUserId: job.owner_user_id,
    organizationId: job.plan.organizationId,
    family: "ai_use",
    name: job.plan.name,
    kind: job.plan.kind,
    flows: (Array.isArray(job.plan.flows) ? job.plan.flows : []).slice(0, 1),
    catalogIds: follow.catalogIds,
    samplesPerAiUse: follow.samplesPerAiUse,
    regionId: job.region_id,
  });
  job.follow_up_job_id = next.id;
  return next.id;
}

async function refreshAfterTick(job: RegionSimulationJobRow): Promise<void> {
  const records = await refreshSimulationFamilyClusters({
    ownerUserId: job.owner_user_id,
    organizationId: job.plan.organizationId,
    regionId: job.region_id || "",
    family: job.family,
    name: job.plan.name,
    kind: job.plan.kind,
    flows: Array.isArray(job.plan.flows) ? job.plan.flows : [],
    strategies: job.plan.strategies,
  });
  if (records.id) job.region_id = records.id;
  job.result = { id: records.id };
}

export async function drainRegionSimulationJobs(
  limit = REGION_SIM_CRON_JOB_CAP,
  opts?: { deadlineMs?: number },
): Promise<string[]> {
  const cap = Math.max(1, Math.min(50, Math.floor(limit) || REGION_SIM_CRON_JOB_CAP));
  const deadlineMs =
    typeof opts?.deadlineMs === "number" && opts.deadlineMs > 0
      ? opts.deadlineMs
      : REGION_SIM_CRON_DEADLINE_MS;
  const startedAt = Date.now();
  const ids: string[] = [];
  if (!supabaseConfigured()) {
    const due = [...memoryJobs.values()]
      .filter((job) => ["queued", "running"].includes(job.status) && leaseExpired(job))
      .slice(0, cap);
    for (const job of due) {
      if (ids.length > 0 && Date.now() - startedAt >= deadlineMs) break;
      await tickRegionSimulationJob(job.id);
      ids.push(job.id);
    }
    return ids;
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("region_simulation_jobs")
    .select("id, lease_until, status")
    .in("status", ["queued", "running"])
    .order("created_at", { ascending: true })
    .limit(cap * 3);
  if (error) throw new Error(error.message);
  for (const row of data || []) {
    if (ids.length >= cap) break;
    if (ids.length > 0 && Date.now() - startedAt >= deadlineMs) break;
    const until = row.lease_until ? new Date(String(row.lease_until)).getTime() : 0;
    if (until && until > Date.now()) continue;
    await tickRegionSimulationJob(String(row.id));
    ids.push(String(row.id));
  }
  return ids;
}

export function jobsPublicPayload(job: RegionSimulationJobRow): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    type: "jobs",
    jobId: job.id,
    family: job.family,
    status: job.status,
    regionId: job.region_id,
    followUpJobId: job.follow_up_job_id,
    progress: job.progress,
    costUsd: job.cost_usd,
    planCursor: job.plan_cursor,
    planLength: regionSimulationPlanTotal(job.plan),
  };
  if (job.error) payload.error = job.error;
  return payload;
}

export { regionSimulationJobsEnabled };
