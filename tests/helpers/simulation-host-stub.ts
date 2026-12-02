/**
 * Deterministic stand-in for the simulation host (POST /simulate/step).
 * Same strategy and seed give the same walk; different strategies differ.
 */

import { createHash } from "node:crypto";
import type { FlowPowRow } from "@/lib/flow-embedding";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import type { RegionSimulationSamplePlan } from "@/lib/regions/region-simulation";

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

export async function simulateExplorationWalk(input: {
  plan: RegionSimulationSamplePlan;
  strategies?: readonly unknown[];
  referenceModel?: SessionBranchModel | null;
}) {
  const { plan } = input;
  const strategy = (input.strategies ?? []).find(
    (row) => (row as { id?: string }).id === plan.strategyId,
  ) as { instructions?: string } | undefined;
  const bytes = digest(`${plan.strategyId}:${plan.seed}`);
  const model = input.referenceModel ?? stubModel(plan.problem);
  const ids = model.branches.map((branch) => branch.id);
  const sequence = bytes.slice(0, 6).map((value) => ids[Math.floor(value * ids.length) % ids.length]!);
  const pow: FlowPowRow[] = sequence.map((branchId, index) => ({
    type: "tool_call",
    tool_name: "simulated",
    tool_action: "step",
    timestamp_ms: 1_000 + index * 500,
    payload: branchId,
    metadata: {
      simulated: true,
      strategyId: plan.strategyId,
      seed: plan.seed,
      instructions: strategy?.instructions ?? plan.strategyId,
    },
  }));
  return { model, sequence, pow, vector: bytes };
}

export async function simulateAiUseRound() {
  throw new Error("AI-use rounds are not stubbed here");
}
