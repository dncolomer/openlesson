/**
 * App-side prepare-problem: compose current embeddings-host routes so a
 * catalog problem is ready (reference embeddings, uncertainty tree, small
 * labelled simulated set). There is no host prepare-problem job.
 *
 * Does not POST a professor-authored tree.
 */

import { explorationStrategyById } from "@/lib/regions/region-simulation";
import { resolveOrgEmbeddingsApiKey } from "@/lib/embeddings/org-keys";
import {
  createFlowcfgCatalogProblem,
  getFlowcfgCatalogDataset,
  getFlowcfgCatalogProblem,
  getFlowcfgProblemUncertaintyTree,
  publishFlowcfgProblem,
  putFlowcfgProblemDraft,
  type FlowcfgCatalogProblem,
  type FlowcfgReferenceSource,
} from "@/lib/flowcfg-embeddings-api";
import { writeVerifyFlowMirrorColumns } from "@/lib/problems/catalog";
import { parseProblemVersion } from "@/lib/problems/session-pin";
import { createSimulationJob, getSimulationJob } from "@/lib/flowcfg-simulate-api";
import type { FlowEmbeddingRaw } from "@/lib/flow-embedding";
import { persistProtocolUnsysModelFromTree } from "@/lib/protocols/ensure-unsys-model-seed";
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
  problem: FlowcfgCatalogProblem,
  draftOnly?: boolean,
): Promise<VerificationFlow> {
  const publishedVersion = parseProblemVersion(problem.published_version ?? problem.version);
  const updated = await runVerificationCommand({
    type: "update",
    ownerUserId: flow.ownerUserId,
    flowId: flow.id,
    embeddingsProblemId: problem.id,
    embeddingsProblemVersion: draftOnly ? undefined : publishedVersion ?? undefined,
    embeddingsTags: draftOnly ? undefined : problem.tags ?? [],
  });
  if (updated.ok && updated.flow) return updated.flow;
  return {
    ...flow,
    embeddingsProblemId: problem.id,
    embeddingsProblemVersion: draftOnly
      ? parseProblemVersion(flow.embeddingsProblemVersion)
      : publishedVersion,
    embeddingsTags: draftOnly ? flow.embeddingsTags ?? [] : problem.tags ?? [],
  };
}

async function ensureHostProblem(input: {
  embeddingsProblemId?: string | null;
  title: string;
  statement: string;
  tags?: string[];
  startingCanvas?: unknown;
  externalRef?: string | null;
  professorRaw?: FlowEmbeddingRaw | null;
  apiKey?: string | null;
  draftOnly?: boolean;
  correction?: boolean;
  expectedBaseVersion?: number | null;
}): Promise<FlowcfgCatalogProblem> {
  const existingId = text(input.embeddingsProblemId);
  const apiKey = input.apiKey;
  if (existingId) {
    const fetched = await getFlowcfgCatalogProblem(existingId, { apiKey });
    if (fetched.ok) {
      const drafted = await putFlowcfgProblemDraft({
        problemId: existingId,
        title: input.title,
        statement: input.statement,
        tags: input.tags,
        starting_canvas: input.startingCanvas,
        expected_base_version: input.expectedBaseVersion,
        apiKey,
      });
      if (input.draftOnly) return drafted;
      return publishFlowcfgProblem({
        problemId: existingId,
        apiKey,
        correction: input.correction,
        expected_base_version: input.expectedBaseVersion,
      });
    }
    throw new Error("Catalog problem was not found.");
  }
  const created = await createFlowcfgCatalogProblem({
    title: input.title,
    statement: input.statement,
    tags: input.tags,
    starting_canvas: input.startingCanvas,
    visibility: "org",
    draft_only: true,
    external_ref: text(input.externalRef) || undefined,
    ...(input.professorRaw ? { raw: input.professorRaw } : {}),
    apiKey,
  });
  if (input.draftOnly) return created;
  return publishFlowcfgProblem({
    problemId: created.id,
    apiKey,
    correction: input.correction,
    expected_base_version: input.expectedBaseVersion,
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
  draftOnly?: boolean;
  correction?: boolean;
}): Promise<PrepareProblemResult> {
  const failed = (error: string): PrepareProblemResult => ({
    embeddingsProblemId: text(input.embeddingsProblemId) || text(input.flow.embeddingsProblemId) || null,
    referenceSource: null,
    treeReady: false,
    labelledSetReady: false,
    status: "failed",
    error,
  });
  try {
    const apiKey = await resolveOrgEmbeddingsApiKey(input.flow.organizationId);
    if (!apiKey) {
      return failed("Embeddings host is not configured.");
    }
    const title = text(input.flow.name) || text(input.flow.topic) || "Problem";
    const statement = text(input.flow.topic) || title;
    const problem = await ensureHostProblem({
      embeddingsProblemId: input.embeddingsProblemId || input.flow.embeddingsProblemId,
      title,
      statement,
      tags: input.flow.embeddingsTags,
      startingCanvas: input.flow.openingCanvasScene ?? input.flow.embeddingsStartingCanvas,
      externalRef: input.flow.id,
      professorRaw: input.professorRaw ?? null,
      apiKey: apiKey || undefined,
      draftOnly: input.draftOnly === true,
      correction: input.correction === true,
      expectedBaseVersion: input.flow.embeddingsProblemVersion,
    });
    const stored = await persistEmbeddingsProblemId(
      input.flow,
      problem,
      input.draftOnly === true,
    );
    await writeVerifyFlowMirrorColumns({
      flowId: stored.id,
      problem,
      draftOnly: input.draftOnly === true,
    });
    const tree = await getFlowcfgProblemUncertaintyTree(problem.id, { apiKey: apiKey || undefined });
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
    await persistProtocolUnsysModelFromTree(stored, tree.tree.tree);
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
