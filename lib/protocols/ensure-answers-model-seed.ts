/**
 * Persist an answers-model seed for a protocol that was published without one
 * (LTI deep-link create, and any other first-start path).
 *
 * Prefer the host GET uncertainty tree from prepare-problem. Generating a
 * second tree on student launch is slow and races the labelled-set job.
 */
import { generateSessionBranchOpening } from "@/lib/session-branch-model-generate";
import { flowUnsysSeedFromModel, parseFlowUnsysSeed } from "@/lib/flow-unsys-seed";
import type { AuthorUnsysModelSeed } from "@/lib/author-unsys-model";
import { getFlowcfgProblemUncertaintyTree } from "@/lib/flowcfg-embeddings-api";
import { modelFromHostUncertaintyTree } from "@/lib/uncertainty-tree-view";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import {
  getVerificationFlowById,
  runVerificationCommand,
} from "@/lib/protocols/verification-flow-repository";

const inflight = new Map<string, Promise<AuthorUnsysModelSeed | null>>();

export function protocolHasAnswersModelSeed(raw: unknown): boolean {
  const seed = parseFlowUnsysSeed(raw);
  return Boolean(seed?.model?.branches?.length);
}

export async function persistProtocolAnswersModelFromTree(
  flow: VerificationFlow,
  tree: unknown,
): Promise<AuthorUnsysModelSeed | null> {
  if (protocolHasAnswersModelSeed(flow.answersModelSeed)) {
    return parseFlowUnsysSeed(flow.answersModelSeed);
  }
  const model = modelFromHostUncertaintyTree(tree);
  const seed = flowUnsysSeedFromModel(model);
  if (!seed) return null;
  const updated = await runVerificationCommand({
    type: "update",
    ownerUserId: flow.ownerUserId,
    flowId: flow.id,
    answersModelSeed: seed,
  });
  if (!updated.ok) return seed;
  return parseFlowUnsysSeed(updated.flow?.answersModelSeed) ?? seed;
}

async function seedFromHostTree(flow: VerificationFlow): Promise<AuthorUnsysModelSeed | null> {
  const problemId = String(flow.embeddingsProblemId || "").trim();
  if (!problemId) return null;
  const fetched = await getFlowcfgProblemUncertaintyTree(problemId);
  if (!fetched.ok) return null;
  return persistProtocolAnswersModelFromTree(flow, fetched.tree.tree);
}

async function ensureOnce(flowId: string): Promise<AuthorUnsysModelSeed | null> {
  const flow = await getVerificationFlowById(flowId);
  if (!flow) return null;
  if (protocolHasAnswersModelSeed(flow.answersModelSeed)) {
    return parseFlowUnsysSeed(flow.answersModelSeed);
  }
  const fromHost = await seedFromHostTree(flow);
  if (fromHost) return fromHost;
  const refreshed = await getVerificationFlowById(flowId);
  if (refreshed && protocolHasAnswersModelSeed(refreshed.answersModelSeed)) {
    return parseFlowUnsysSeed(refreshed.answersModelSeed);
  }
  const prepared = await generateSessionBranchOpening({
    kind: "verification",
    chapterTitle: flow.name,
    chapterBrief: flow.topic,
    problem: flow.topic || flow.name,
    artifacts: flow.artifacts,
    openingCanvasScene: flow.openingCanvasScene,
  });
  if (!prepared.ok) return null;
  const seed = flowUnsysSeedFromModel(prepared.model, prepared.embeddingsModelId);
  if (!seed) return null;
  const updated = await runVerificationCommand({
    type: "update",
    ownerUserId: flow.ownerUserId,
    flowId: flow.id,
    answersModelSeed: seed,
  });
  if (!updated.ok) return seed;
  return parseFlowUnsysSeed(updated.flow?.answersModelSeed) ?? seed;
}

export async function ensureProtocolAnswersModelSeed(
  flowId: string,
): Promise<AuthorUnsysModelSeed | null> {
  const id = String(flowId || "").trim();
  if (!id) return null;
  const pending = inflight.get(id);
  if (pending) return pending;
  const promise = ensureOnce(id).finally(() => {
    inflight.delete(id);
  });
  inflight.set(id, promise);
  return promise;
}
