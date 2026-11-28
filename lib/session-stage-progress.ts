/**
 * Shared live-stage HUD grammar for knowledge verification protocols.
 * Index 01 sits on the stage. The line beside it is pass, policy, or time.
 */

import { formatCountdown } from "@/lib/verify-session/verify-session-client-helpers";
import {
  recommendSessionBranchAction,
  type SessionBranchModel,
} from "@/lib/session-branch-model";

export const SESSION_STAGE_INDEX = "01";

export const FLOW_END_KICKERS = {
  verify: "Verify",
} as const;

export type SessionStageKind = keyof typeof FLOW_END_KICKERS;

export function sessionLearnPolicyProgressLabel(
  model: SessionBranchModel | null | undefined,
): string {
  if (!model) return "Policy";
  const recommended = recommendSessionBranchAction(model, model.focusId);
  if (!recommended) return "Policy";
  return `Policy · ${recommended.leads}`;
}

export function sessionStageProgressLine(input: {
  kind: SessionStageKind;
  remainingSeconds?: number;
}): { index: string; label: string } {
  const seconds = Math.max(0, Math.floor(Number(input.remainingSeconds) || 0));
  return { index: SESSION_STAGE_INDEX, label: formatCountdown(seconds) };
}
