import { billedUserIdForSession } from "@/lib/credits/ledger";
import type { FlowSessionKind } from "@/lib/credits/constants";

/**
 * Protocol starts are covered by the hosted platform fee (or self-host).
 * Do not write credit_ledger rows or 402 the runner.
 */
export async function debitClaimedFlowSession(input: {
  ownerUserId: string | null | undefined;
  runnerUserId: string | null | undefined;
  flowKind: FlowSessionKind;
}): Promise<{ billedUserId: string } | null> {
  void input.flowKind;
  const owner = String(input.ownerUserId || "").trim();
  const runner = String(input.runnerUserId || "").trim();
  const ownerUserId = owner || runner;
  if (!ownerUserId) return null;
  return {
    billedUserId: billedUserIdForSession({
      runnerUserId: runner || null,
      ownerUserId,
    }),
  };
}

export async function refundClaimedFlowSession(billedUserId: string | null | undefined) {
  void billedUserId;
}
