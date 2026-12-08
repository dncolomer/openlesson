/**
 * Persist an answers-model seed for a protocol that was published without one
 * (LTI deep-link create, and any other first-start path).
 */
import { generateSessionBranchOpening } from "@/lib/session-branch-model-generate";
import { flowUnsysSeedFromModel, parseFlowUnsysSeed } from "@/lib/flow-unsys-seed";
import type { AuthorUnsysModelSeed } from "@/lib/author-unsys-model";
import {
  getVerificationFlowById,
  runVerificationCommand,
} from "@/lib/protocols/verification-flow-repository";

export function protocolHasAnswersModelSeed(raw: unknown): boolean {
  const seed = parseFlowUnsysSeed(raw);
  return Boolean(seed?.model?.branches?.length);
}

export async function ensureProtocolAnswersModelSeed(
  flowId: string,
): Promise<AuthorUnsysModelSeed | null> {
  const id = String(flowId || "").trim();
  if (!id) return null;
  const flow = await getVerificationFlowById(id);
  if (!flow) return null;
  if (protocolHasAnswersModelSeed(flow.answersModelSeed)) {
    return parseFlowUnsysSeed(flow.answersModelSeed);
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
