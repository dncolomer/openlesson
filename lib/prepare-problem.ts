/**
 * App-side prepare-problem: compose current embeddings-host routes so a
 * catalog problem is ready (reference embeddings, uncertainty tree, small
 * labelled simulated set). There is no host prepare-problem job.
 *
 * Does not POST a professor-authored tree.
 */

import { explorationStrategyById } from "@/lib/regions/region-simulation";
import {
  createFlowcfgCatalogProblem,
  flowcfgEmbeddingsConfigured,
  getFlowcfgCatalogDataset,
  getFlowcfgCatalogProblem,
  getFlowcfgProblemUncertaintyTree,
  type FlowcfgCatalogProblem,
  type FlowcfgReferenceSource,
} from "@/lib/flowcfg-embeddings-api";
import { createSimulationJob, getSimulationJob } from "@/lib/flowcfg-simulate-api";
import type { FlowEmbeddingRaw } from "@/lib/flow-embedding";
import { persistProtocolAnswersModelFromTree } from "@/lib/protocols/ensure-answers-model-seed";
import { hydrateSessionBranchModel } from "@/lib/session-branch-model";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { runVerificationCommand } from "@/lib/protocols/verification-flow-repository";

export const PREPARE_PROBLEM_LABELLED_SAMPLES = 3;
export const PREPARE_PROBLEM_STRATEGY_ID = "balanced";

export type PrepareProblemStatus = "ready" | "preparing" | "failed";

export type PrepareProblemResult = {
  embeddingsProblemId: string | null;
  referenceSource: FlowcfgReferenceSource | null;
  treeReady: boolean;
  labelledSetReady: boolean;
  status: PrepareProblemStatus;
  error?: string;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function labelledStrategy() {
  return (
    explorationStrategyById(PREPARE_PROBLEM_STRATEGY_ID) ?? {
      id: PREPARE_PROBLEM_STRATEGY_ID,
      name: "Balanced",
      description: "",
      instructions:
        "Explore early to reduce uncertainty, then commit to the best remaining path.",
    }
  );
}

async function persistEmbeddingsProblemId(
  flow: VerificationFlow,
  embeddingsProblemId: string,
): Promise<VerificationFlow> {
  const updated = await runVerificationCommand({
    type: "update",
    ownerUserId: flow.ownerUserId,
    flowId: flow.id,
    embeddingsProblemId,
  });
  if (updated.ok && updated.flow) return updated.flow;
  return { ...flow, embeddingsProblemId };
}

async function ensureHostProblem(input: {
  embeddingsProblemId?: string | null;
  title: string;
  statement: string;
  professorRaw?: FlowEmbeddingRaw | null;
}): Promise<FlowcfgCatalogProblem> {
  const existingId = text(input.embeddingsProblemId);
  if (existingId) {
    const fetched = await getFlowcfgCatalogProblem(existingId);
    if (fetched.ok) return fetched.problem;
    throw new Error("Catalog problem was not found.");
  }
  return createFlowcfgCatalogProblem({
    title: input.title,
    statement: input.statement,
    ...(input.professorRaw ? { raw: input.professorRaw } : {}),
  });
}

async function ensureLabelledSet(input: {
  problem: FlowcfgCatalogProblem;
  tree: unknown;
}): Promise<boolean> {
  const dataset = await getFlowcfgCatalogDataset(input.problem.id);
  if (dataset.ok && dataset.dataset.total > 0) return true;
  const strategy = labelledStrategy();
  const tree = hydrateSessionBranchModel(input.tree);
  const job = await createSimulationJob({
    idempotencyKey: `prepare-problem:${input.problem.id}`,
    label: input.problem.title || input.problem.id,
    flows: [
      {
        id: input.problem.id,
        name: input.problem.title || input.problem.id,
        problems: [input.problem.statement || input.problem.title || input.problem.id],
        referenceModel: tree,
      },
    ],
    strategies: [{ id: strategy.id, name: strategy.name, instructions: strategy.instructions }],
    samplesPerStrategy: PREPARE_PROBLEM_LABELLED_SAMPLES,
    includeHumanData: false,
  });
  for (let i = 0; i < 4; i += 1) {
    const status = await getSimulationJob(job.id, { cursor: 0, limit: 50 });
    if (status.status === "completed") return true;
    if (status.status === "failed" || status.status === "cancelled") return false;
  }
  return true;
}

export async function prepareProblem(input: {
  flow: VerificationFlow;
  embeddingsProblemId?: string | null;
  professorRaw?: FlowEmbeddingRaw | null;
}): Promise<PrepareProblemResult> {
  const failed = (error: string): PrepareProblemResult => ({
    embeddingsProblemId: text(input.embeddingsProblemId) || text(input.flow.embeddingsProblemId) || null,
    referenceSource: null,
    treeReady: false,
    labelledSetReady: false,
    status: "failed",
    error,
  });
  if (!flowcfgEmbeddingsConfigured()) {
    return failed("Embeddings host is not configured.");
  }
  try {
    const title = text(input.flow.name) || text(input.flow.topic) || "Problem";
    const statement = text(input.flow.topic) || title;
    const problem = await ensureHostProblem({
      embeddingsProblemId: input.embeddingsProblemId || input.flow.embeddingsProblemId,
      title,
      statement,
      professorRaw: input.professorRaw ?? null,
    });
    const stored = await persistEmbeddingsProblemId(input.flow, problem.id);
    const tree = await getFlowcfgProblemUncertaintyTree(problem.id);
    if (!tree.ok) {
      return {
        embeddingsProblemId: problem.id,
        referenceSource: problem.reference_source ?? null,
        treeReady: false,
        labelledSetReady: false,
        status: "failed",
        error: "The uncertainty tree could not be prepared.",
      };
    }
    await persistProtocolAnswersModelFromTree(stored, tree.tree.tree);
    // Labelled samples are for class maps. Students only need the tree seed
    // to open the canvas, so do not hold that gate on the simulation job.
    void ensureLabelledSet({
      problem,
      tree: tree.tree.tree,
    }).catch(() => undefined);
    return {
      embeddingsProblemId: problem.id,
      referenceSource: problem.reference_source ?? null,
      treeReady: true,
      labelledSetReady: true,
      status: "ready",
    };
  } catch (error) {
    return failed(error instanceof Error ? error.message : "Could not prepare the problem");
  }
}
