import { OPTIONAL_FLOW_ENFORCED_CHANNELS } from "@/lib/flow-channels";
import { acceptProtocolPublish, emptyProtocolDraft, normalizeFlowName } from "@/lib/product-flow";
import { parseProblemCommandsConfig } from "@/lib/extended-commands";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { runVerificationCommand } from "@/lib/protocols/verification-flow-repository";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";

export function learnerProblemText(problem: string, note?: string): string {
  const statement = String(problem || "").trim();
  const extra = String(note || "").trim();
  if (!statement) return "";
  return extra ? `${statement}\n\n${extra}` : statement;
}

export async function createLtiAuthoredProtocol(input: {
  ownerUserId: string;
  organizationId: string;
  title: string;
  problem: string;
  note?: string;
  commands?: unknown;
  durationMinutes?: number | null;
  openingCanvasScene?: unknown;
  embeddingsProblemId?: string | null;
}): Promise<{ ok: true; flow: VerificationFlow } | { ok: false; reason: string }> {
  const ownerUserId = String(input.ownerUserId || "").trim();
  const organizationId = String(input.organizationId || "").trim();
  if (!ownerUserId) return { ok: false, reason: "owner_required" };
  if (!organizationId) return { ok: false, reason: "organization_required" };
  const draft = {
    ...emptyProtocolDraft(),
    name: normalizeFlowName(input.title),
    challenge: learnerProblemText(input.problem, input.note),
    commands: parseProblemCommandsConfig(input.commands, { strict: false }),
    enforcedChannels: { ...OPTIONAL_FLOW_ENFORCED_CHANNELS },
    openingCanvasScene: parseFlowOpeningCanvasScene(input.openingCanvasScene),
    ...(input.durationMinutes != null ? { durationMinutes: input.durationMinutes } : {}),
  };
  const accepted = acceptProtocolPublish(draft);
  if (!accepted.ok) return { ok: false, reason: accepted.reason };
  const created = await runVerificationCommand({
    type: "create",
    ownerUserId,
    organizationId,
    name: accepted.name,
    topic: accepted.challenge,
    artifacts: accepted.artifacts,
    exactProblemOnCanvas: accepted.exactProblemOnCanvas,
    openingCanvasScene: accepted.openingCanvasScene,
    generateProblemOnOpen: accepted.generateProblemOnOpen,
    durationMinutes: accepted.durationMinutes,
    actionCatalog: accepted.actionCatalog,
    answersModelSeed: accepted.answersModelSeed,
    commands: accepted.commands,
    enforcedChannels: accepted.enforcedChannels,
    protocolSettingId: accepted.protocolSettingId,
    requireStudyCode: accepted.requireStudyCode,
    embeddingsProblemId: input.embeddingsProblemId,
  });
  if (!created.ok || !created.flow) {
    return { ok: false, reason: created.ok ? "create_failed" : created.reason };
  }
  return { ok: true, flow: created.flow };
}
