import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SessionFieldLoader } from "@/components/session-view/session-field-gate";
import {
  SessionPolicyProvider,
  useSessionMarkCanvasEffects,
} from "@/components/session-view/session-policy-context";
import { applyVerificationCommand, emptyVerificationState } from "@/lib/protocols/verification-flow";
import {
  canvasEffectGateApply,
  canvasEffectGateRegister,
  emptyCanvasEffectGate,
  sessionActionsMayCommit,
} from "@/lib/session-canvas-effect-gate";
import {
  advanceSessionBranchModel,
  normalizeSessionBranchModel,
  recommendSessionBranchAction,
  sessionBranchById,
  type SessionBranchModel,
} from "@/lib/session-branch-model";
import {
  clearSessionBranchFieldCache,
  loadSessionBranchField,
  readSessionBranchFieldCache,
  sessionBranchFieldLoadDecision,
  sessionBranchFieldRequestKey,
  sessionClockMayStart,
  subscribeSessionBranchField,
} from "@/lib/session-branch-field-load";
import {
  sessionActionPricesVisible,
  sessionCanvasMayOpen,
  sessionFieldLoadProgress,
} from "@/lib/session-field-gate";
import {
  policyScoreFromUnknown,
  scorePolicySequence,
  sessionPolicySnapshot,
} from "@/lib/session-policy-score";

import type { SessionMarkCanvasEffect } from "@/lib/session-mark-canvas";
import { buildRegionFromFlowEmbeddings, verificationProofEmbedding } from "@/lib/protocols/verification-flow";

const ROOT = process.cwd();

function read(path: string): string {
  return readFileSync(join(ROOT, path), "utf8");
}

describe("session field gate", () => {
  it("keeps the canvas closed until a tree is ready", () => {
    expect(sessionCanvasMayOpen(null)).toBe(false);
    expect(sessionCanvasMayOpen(undefined)).toBe(false);
    expect(sessionCanvasMayOpen({ status: "idle", model: null })).toBe(false);
    expect(sessionCanvasMayOpen({ status: "preparing", model: null })).toBe(false);
    expect(sessionCanvasMayOpen({ status: "failed", model: null })).toBe(false);
    const model = normalizeSessionBranchModel(
      {
        premise: "A ready field.",
        regions: [{ title: "Region", observation: "The region is open." }],
      },
      "Ready",
    );
    expect(model).toBeTruthy();
    expect(sessionCanvasMayOpen({ status: "ready", model: null })).toBe(false);
    expect(sessionCanvasMayOpen({ status: "preparing", model })).toBe(false);
    expect(sessionCanvasMayOpen({ status: "ready", model })).toBe(true);
  });

  it("shows prices only on Learn", () => {
    expect(sessionActionPricesVisible("learn")).toBe(true);
    expect(sessionActionPricesVisible("calibrate")).toBe(false);
    expect(sessionActionPricesVisible("verification")).toBe(false);
    expect(sessionActionPricesVisible(null)).toBe(false);
  });

  it("reports load progress and a refusal without opening", () => {
    const start = sessionFieldLoadProgress({ status: "preparing", elapsedMs: 0 });
    const later = sessionFieldLoadProgress({ status: "preparing", elapsedMs: 20_000 });
    const ready = sessionFieldLoadProgress({ status: "ready", elapsedMs: 20_000 });
    const failed = sessionFieldLoadProgress({
      status: "failed",
      elapsedMs: 20_000,
      error: "The field came back too small to work in.",
    });
    expect(start.percent).toBeLessThan(100);
    expect(later.percent).toBeGreaterThan(start.percent);
    expect(later.percent).toBeLessThan(100);
    expect(later.label).not.toBe(start.label);
    expect(start.label).toBe("Preparing your problem.");
    expect(
      sessionFieldLoadProgress({ status: "preparing", elapsedMs: 50_000 }).label,
    ).toContain("uncertainty tree");
    expect(ready.percent).toBe(100);
    expect(failed.label).toContain("too small");
    expect(sessionCanvasMayOpen({ status: "failed", model: null })).toBe(false);
    const loader = renderToStaticMarkup(
      createElement(SessionFieldLoader, { status: "preparing", error: null }),
    );
    expect(loader).toContain('data-session-field-open="false"');
    expect(loader).toContain('role="progressbar"');
    expect(loader).toContain(start.label);
    const failedLoader = renderToStaticMarkup(
      createElement(SessionFieldLoader, {
        status: "failed",
        error: "This problem is still being prepared. Try again.",
        onRetry: () => {},
      }),
    );
    expect(failedLoader).toContain("data-session-field-retry");
    expect(failedLoader).toContain("Try again");
  });

});

function pricedNode(title: string) {
  return {
    title,
    observation: `${title} is open.`,
    closePrice: 10,
    keepPrice: 40,
    discardPrice: 80,
    insightPrice: 90,
    closeObservation: `Closing ${title} writes the next observation.`,
    keepObservation: `Keeping ${title} writes the next observation.`,
    discardObservation: `Discarding ${title} writes the next observation.`,
    insightObservation: `Insight on ${title} writes the next observation.`,
  };
}

function fixtureTree(): SessionBranchModel {
  const region = pricedNode("Region");
  const model = normalizeSessionBranchModel(
    {
      premise: "A priced field.",
      ...pricedNode("Premise"),
      regions: [
        {
          ...region,
          edgePrice: 10,
          avenues: [pricedNode("Avenue")],
        },
        {
          ...pricedNode("Dear region"),
          edgePrice: 80,
          avenues: [pricedNode("Dear avenue")],
        },
      ],
    },
    "Priced",
  );
  if (!model) throw new Error("fixture tree was refused");
  return model;
}

function walkSequence(
  model: SessionBranchModel,
  pick: (
    bestId: string,
    edges: { toId: string; price: number }[],
  ) => string,
): string[] {
  const sequence: string[] = [];
  let cursor = model;
  for (let step = 0; step < 3; step += 1) {
    const focus = sessionBranchById(cursor, cursor.focusId);
    const best = recommendSessionBranchAction(cursor, cursor.focusId);
    if (!focus || !best) break;
    const toId = pick(best.toId, focus.edges);
    if (!toId) break;
    sequence.push(toId);
    const next = advanceSessionBranchModel(cursor, { toId, fromId: cursor.focusId });
    if (next === cursor) break;
    cursor = next;
  }
  return sequence;
}

describe("policy score against the prepared tree", () => {
  const model = fixtureTree();
  const lowest = walkSequence(model, (bestId) => bestId);
  const higher = walkSequence(model, (bestId, edges) => {
    const dearer = edges
      .filter((edge) => edge.toId !== bestId)
      .sort((a, b) => b.price - a.price)[0];
    if (!dearer || dearer.price <= (edges.find((edge) => edge.toId === bestId)?.price ?? 0)) {
      return bestId;
    }
    return dearer.toId;
  });

  it("scores the lowest-priced sequence closer than a dearer sequence on the same tree", () => {
    const near = scorePair(model, lowest);
    const far = scorePair(model, higher);
    expect(near.steps).toBeGreaterThan(0);
    expect(far.steps).toBe(near.steps);
    expect(near.distance).toBeLessThan(far.distance);
    expect(near.sequence).not.toEqual(far.sequence);
  });


  it("changes the path embedding when the sequence changes; speech stays on Path", async () => {
    const prompt = "The person spoke the observation.";
    const speech = await verificationProofEmbedding({
      prompt,
      source: "runner",
      policy: { model, sequence: lowest },
    });
    const otherSequence = await verificationProofEmbedding({
      prompt,
      source: "runner",
      policy: { model, sequence: higher },
    });
    const canvas = await verificationProofEmbedding({
      prompt,
      source: "skill",
      policy: { model, sequence: lowest },
    });
    const speechText = await verificationProofEmbedding({
      prompt,
      source: "runner",
      policy: { model, sequence: lowest },
      channel: "path_text",
    });
    const canvasText = await verificationProofEmbedding({
      prompt,
      source: "skill",
      policy: { model, sequence: lowest },
      channel: "path_text",
    });
    expect(speech).not.toEqual(otherSequence);
    expect(speech).toEqual(canvas);
    expect(speechText).toEqual(canvasText);
    expect(speech).toHaveLength(96);
  });

  it("builds a verification region from the policy-score embeddings", async () => {
    const prompt = "What does this question ask the person to notice?";
    const low = await verificationProofEmbedding({
      prompt,
      source: "runner",
      policy: { model, sequence: lowest },
    });
    const high = await verificationProofEmbedding({
      prompt,
      source: "runner",
      policy: { model, sequence: higher },
    });
    const promptOnly = await verificationProofEmbedding({
      prompt,
      source: "runner",
    });
    expect(low).toHaveLength(96);
    expect(low).not.toEqual(high);
    expect(low).not.toEqual(promptOnly);
    expect(policyScoreFromUnknown(null)).toBeNull();
    expect(policyScoreFromUnknown({ model: { branches: [] }, sequence: lowest })).toBeNull();
    const region = buildRegionFromFlowEmbeddings({
      name: "Policy field",
      flowId: "flow-policy",
      items: [
        { id: "low", flowId: "flow-policy", embedding: low },
        { id: "high", flowId: "flow-policy", embedding: high },
        { id: "other", flowId: "flow-other", embedding: promptOnly },
      ],
    });
    const promptRegion = buildRegionFromFlowEmbeddings({
      name: "Prompt field",
      flowId: "flow-policy",
      items: [
        { id: "a", flowId: "flow-policy", embedding: promptOnly },
        { id: "b", flowId: "flow-policy", embedding: promptOnly },
      ],
    });
    expect(region.subject_count).toBe(2);
    expect(region.embedding_model_id).toBe("flowcfg-v2.1-learned-d96");
    expect(region.centroid).not.toEqual(promptRegion.centroid);
  });

  it("stores a policy-only calibration proof and still writes the existing proof of work", () => {
    const scored = scorePolicySequence(model, lowest);
    const event = {
      type: "policy_score" as const,
      questionId: "policy",
      text: `policy distance ${scored.distance}`,
      source: "typed" as const,
    };
    const created = applyVerificationCommand(emptyVerificationState(), {
      type: "create",
      topic: "Continuity",
      id: "flow-policy",
      publicToken: "token-policy",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const claimed = applyVerificationCommand(created.state, {
      type: "claim",
      flowId: created.flow.id,
      identity: "ada",
    });
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;
    const empty = applyVerificationCommand(claimed.state, {
      type: "addResult",
      flowId: created.flow.id,
      identity: "ada",
      prompt: "",
      source: "runner",
    });
    expect(empty.ok).toBe(false);
    const proved = applyVerificationCommand(claimed.state, {
      type: "addResult",
      flowId: created.flow.id,
      identity: "ada",
      prompt: event.text,
      source: "runner",
    });
    expect(proved.ok).toBe(true);
    if (!proved.ok || !proved.result) return;
    expect(proved.result.prompt).toContain("policy distance");

    const verificationEnd = read("components/verify-session/use-verify-session-flow.ts");
    const verificationCanvas = read("components/verify-session/verify-session-phases.tsx");
    const publicVerification = read("components/VerificationFlowRunner.tsx");
    const results = read("app/api/verification-flow/public/[token]/results/route.ts");

    const verificationFinish = verificationEnd.slice(verificationEnd.indexOf("async function endSession"));
    expect(verificationFinish).toContain("postTutoringSessionComplete");
    expect(verificationFinish).toContain("flushPendingPow");
    expect(verificationFinish).toContain("onLocalProof");
    expect(verificationFinish).toContain('if (s.kind === "verify") {');
    expect(verificationFinish.indexOf('if (s.kind === "verify") {')).toBeLessThan(
      verificationFinish.indexOf("getIlePostSessionPath"),
    );
    expect(verificationCanvas).toContain("handleCanvasPowActions");
    expect(verificationCanvas).toContain("uploadTapWorkCanvasPow");
    expect(publicVerification).toContain("policy: input.policy ?? null");
    expect(results).toContain("buildFlowEmbeddingRaw");
    expect(results).toContain("buildPublicVerificationEmbeddingPow");
    expect(results).toContain("listProofOfWorkForRun");
    expect(results).toContain("persistCompletedFlowEmbedding");
    expect(results).toContain("policyScoreFromUnknown");
    expect(results).toContain("prompt");
  });
});

function scorePair(model: SessionBranchModel, sequence: readonly string[]) {
  return scorePolicySequence(model, sequence);
}

function pricedActions(title: string, close: number, keep: number) {
  return {
    title,
    observation: `${title} is open.`,
    closePrice: close,
    keepPrice: keep,
    discardPrice: 80,
    insightPrice: 95,
    closeObservation: `Closing ${title}.`,
    keepObservation: `Keeping ${title}.`,
    discardObservation: `Discarding ${title}.`,
    insightObservation: `Insight on ${title}.`,
  };
}

describe("policy score starts from the prepared tree", () => {
  it("keeps the birth tree after the live slot has advanced", () => {
    const birth = normalizeSessionBranchModel(
      {
        premise: "A priced field.",
        ...pricedActions("Premise", 10, 40),
        regions: [pricedActions("Region", 90, 10)],
      },
      "Priced",
    );
    expect(birth).toBeTruthy();
    if (!birth) return;
    const afterClose = advanceSessionBranchModel(birth, { toId: "r1", fromId: birth.focusId });
    expect(afterClose.focusId).not.toBe(birth.focusId);
    expect(afterClose.focusId).toBe("r1");

    const opened = sessionPolicySnapshot(null, { status: "ready", model: birth }, [
      { hiddenStateId: "r1" },
    ]);
    const replayed = sessionPolicySnapshot(
      opened.prepared,
      { status: "ready", model: afterClose },
      [{ hiddenStateId: "r1" }],
    );
    expect(replayed.snapshot.model).toBe(birth);
    const fuller = normalizeSessionBranchModel(
      {
        premise: "A priced field.",
        ...pricedActions("Premise", 10, 40),
        regions: [pricedActions("Region", 90, 10), pricedActions("Later", 15, 30)],
      },
      "Priced",
    );
    expect(fuller).toBeTruthy();
    if (!fuller) return;
    const upgraded = sessionPolicySnapshot(
      replayed.prepared,
      { status: "ready", model: afterClose, birth: fuller },
      [{ hiddenStateId: "r1" }],
    );
    expect(upgraded.snapshot.model).toBe(fuller);
    expect(replayed.snapshot.sequence).toEqual(["r1"]);

    const fromPrepared = scorePolicySequence(replayed.snapshot.model!, replayed.snapshot.sequence);
    const fromAdvanced = scorePolicySequence(afterClose, replayed.snapshot.sequence);
    const dearerPath = scorePolicySequence(fuller, ["r2"]);
    expect(fromPrepared.steps).toBeGreaterThan(0);
    expect(fromPrepared.distance).toBeLessThan(dearerPath.distance);
    expect(fromPrepared).toEqual(scorePolicySequence(birth, ["r1"]));
    expect(fromAdvanced.sequence).toEqual(["r1"]);

    expect(fromPrepared.distance).toBe(scorePolicySequence(birth, ["r1"]).distance);

    const cleared = sessionPolicySnapshot(birth, { status: "preparing", model: null }, []);
    expect(cleared.snapshot.model).toBeNull();
    const nextTree = normalizeSessionBranchModel(
      {
        premise: "Another field.",
        ...pricedActions("Next", 5, 50),
        regions: [pricedActions("Next region", 5, 50)],
      },
      "Next",
    );
    expect(nextTree).toBeTruthy();
    if (!nextTree) return;
    const reborn = sessionPolicySnapshot(cleared.prepared, { status: "ready", model: nextTree }, []);
    expect(reborn.snapshot.model).toBe(nextTree);

    const bridge = read("components/session-view/session-policy-context.tsx");
    const bridgeBody = bridge.slice(bridge.indexOf("function SessionPolicyBridge"));
    expect(bridgeBody).toContain("sessionPolicySnapshot(");
    expect(bridgeBody).toContain("target.current = next.snapshot");
    expect(bridgeBody).not.toContain("slot.model");
  });
});

function CaptureBridge({
  hold,
}: {
  hold: { bridge: ReturnType<typeof useSessionMarkCanvasEffects> };
}) {
  hold.bridge = useSessionMarkCanvasEffects();
  return null;
}

describe("sidebar actions wait until the canvas can place an observation", () => {
  it("queues a press until the canvas effect is registered, then delivers it", () => {
    let state = emptyCanvasEffectGate();
    const waiting = canvasEffectGateApply(state, { kind: "try", branchId: "root" });
    expect(waiting.deliver).toBe(false);
    state = waiting.state;
    const opened = canvasEffectGateRegister(state, true);
    expect(opened.flush.map((effect) => effect.kind)).toEqual(["try"]);
    expect(opened.state.handlerReady).toBe(true);
    const live = canvasEffectGateApply(opened.state, { kind: "hold", branchId: "root" });
    expect(live.deliver).toBe(true);
    expect(live.state.queued).toHaveLength(0);
    expect(sessionActionsMayCommit({ bridge: true, ready: false, direct: false })).toBe(false);
    expect(sessionActionsMayCommit({ bridge: true, ready: true, direct: false })).toBe(true);
    expect(sessionActionsMayCommit({ bridge: false, ready: false, direct: false })).toBe(true);

    const hold: { bridge: ReturnType<typeof useSessionMarkCanvasEffects> } = { bridge: null };
    renderToStaticMarkup(
      createElement(
        SessionPolicyProvider,
        null,
        createElement(CaptureBridge, { hold }),
      ),
    );
    const delivered: SessionMarkCanvasEffect[] = [];
    hold.bridge?.apply({ kind: "try", branchId: "root" });
    hold.bridge?.register((effect) => {
      delivered.push(effect);
    });
    expect(delivered.map((effect) => effect.kind)).toEqual(["try"]);
  });

  it("does not ship the skipped four-mark rail React", () => {
    expect(existsSync(join(process.cwd(), "components/session-view/session-mark-controls.tsx"))).toBe(
      false,
    );
  });

  it("builds the field on the tips screen and starts the clock only when that field is ready", async () => {
    clearSessionBranchFieldCache();
    expect(sessionClockMayStart({ mode: "learn", fieldReady: false })).toBe(false);
    expect(sessionClockMayStart({ mode: "calibrate", fieldReady: false })).toBe(false);
    expect(sessionClockMayStart({ mode: "verification", fieldReady: false })).toBe(false);
    expect(sessionClockMayStart({ mode: "learn", fieldReady: true })).toBe(true);
    expect(sessionClockMayStart({ mode: "calibrate", fieldReady: true })).toBe(true);
    expect(sessionClockMayStart({ mode: "verification", fieldReady: true })).toBe(true);
    expect(sessionClockMayStart({ mode: "tap", fieldReady: false })).toBe(true);
    expect(sessionClockMayStart({ mode: "exercise", fieldReady: false })).toBe(true);
    expect(sessionBranchFieldLoadDecision(null)).toBe("fetch");
    expect(sessionBranchFieldLoadDecision({ status: "preparing" })).toBe("join");
    expect(sessionBranchFieldLoadDecision({ status: "ready" })).toBe("reuse");
    expect(sessionBranchFieldLoadDecision({ status: "failed" })).toBe("fetch");

    let calls = 0;
    let release: (response: Response) => void = () => {};
    const input = {
      chapterTitle: "Just war",
      chapterBrief: "A cause can fail.",
      sessionId: "session-1",
      scope: "chapter-1",
    };
    const first = loadSessionBranchField(input, {
      fetchImpl: () => {
        calls += 1;
        return new Promise<Response>((resolve) => {
          release = resolve;
        });
      },
    });
    const joined = loadSessionBranchField(input, {
      fetchImpl: async () => {
        calls += 1;
        return new Response("should not run", { status: 500 });
      },
    });
    release(new Response(JSON.stringify({ model: { branches: [{ id: "root" }] } }), { status: 200 }));
    const [ready, shared] = await Promise.all([first, joined]);
    expect(ready.ok).toBe(true);
    expect(shared.ok).toBe(true);
    if (ready.ok && shared.ok) expect(shared.model).toBe(ready.model);
    expect(calls).toBe(1);
    const reused = await loadSessionBranchField(input, {
      fetchImpl: async () => {
        calls += 1;
        return new Response(JSON.stringify({ model: { branches: [{ id: "other" }] } }), { status: 200 });
      },
    });
    expect(reused.ok).toBe(true);
    if (ready.ok && reused.ok) expect(reused.model).toBe(ready.model);
    expect(calls).toBe(1);

    const refused = await loadSessionBranchField(
      { ...input, scope: "refused" },
      {
        fetchImpl: async () =>
          new Response(JSON.stringify({ error: { message: "The field came back too small." } }), {
            status: 422,
          }),
      },
    );
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error).toContain("too small");
    expect(sessionClockMayStart({ mode: "learn", fieldReady: refused.ok })).toBe(false);
    const retried = await loadSessionBranchField(
      { ...input, scope: "refused" },
      {
        fetchImpl: async () =>
          new Response(JSON.stringify({ model: { branches: [{ id: "root" }] } }), { status: 200 }),
      },
    );
    expect(retried.ok).toBe(true);

    const tap = sliceBetween(
      read("components/verify-session/use-verify-session-flow.ts"),
      "async function startSession",
      "function restartBriefingFlow",
    );
    const firstClock = tap.indexOf("startedAt: startedAtMs");
    const secondClock = tap.indexOf("startedAt: startedAtMs", firstClock + 1);
    expect(tap.lastIndexOf("loadSessionBranchField", firstClock)).toBeGreaterThan(-1);
    expect(tap.lastIndexOf("sessionClockMayStart", firstClock)).toBeGreaterThan(-1);
    expect(tap.lastIndexOf("loadSessionBranchField", secondClock)).toBeGreaterThan(firstClock);
    expect(tap.lastIndexOf('kind === "verify"', secondClock)).toBeGreaterThan(firstClock);

    expect(read("components/verify-session/verify-session-phases.tsx")).toContain("<IleStartLoading");
    expect(read("components/verify-session/verify-session-phases.tsx")).toContain(
      'kind === "verify"',
    );
    expect(read("components/session-view/session-page-loading.tsx")).toContain("<IleStartLoading");
    expect(existsSync(join(ROOT, "components/exercise-tap/exercise-tap-phases.tsx"))).toBe(false);
    expect(read("components/session-view/session-branch-prepare.tsx")).toContain("loadSessionBranchField");
  });

  it("retries a preparing branch-model response until the seed is ready", async () => {
    clearSessionBranchFieldCache();
    let calls = 0;
    const loaded = await loadSessionBranchField(
      {
        chapterTitle: "Just war",
        chapterBrief: "A cause can fail.",
        sessionId: "session-prep",
        scope: "prep",
      },
      {
        seedRetryMs: 0,
        seedWaitMs: 60_000,
        fetchImpl: async () => {
          calls += 1;
          if (calls < 3) {
            return new Response(JSON.stringify({ preparing: true }), { status: 202 });
          }
          return new Response(JSON.stringify({ model: { branches: [{ id: "root" }] }, done: true }), {
            status: 200,
          });
        },
      },
    );
    expect(loaded.ok).toBe(true);
    expect(calls).toBe(3);
  });

  it("leaves a retry path when the seed is still not ready", async () => {
    clearSessionBranchFieldCache();
    let now = 0;
    const loaded = await loadSessionBranchField(
      {
        chapterTitle: "Just war",
        chapterBrief: "A cause can fail.",
        sessionId: "session-timeout",
        scope: "timeout",
      },
      {
        seedRetryMs: 0,
        seedWaitMs: 10,
        now: () => now,
        sleep: async () => {
          now += 10;
        },
        fetchImpl: async () => new Response(JSON.stringify({ preparing: true }), { status: 202 }),
      },
    );
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.error).toContain("still being prepared");
  });

  it("returns the opening field and applies a later batch without waiting for it", async () => {
    clearSessionBranchFieldCache();
    const input = {
      chapterTitle: "Just war",
      chapterBrief: "A cause can fail.",
      sessionId: "session-grow",
      scope: "grow",
    };
    const openingModel = {
      chapterTitle: "Just war",
      rootId: "root",
      focusId: "root",
      step: 0,
      branches: [
        { id: "root" },
        { id: "r1" },
      ],
      boardNotes: [],
    };
    const continuation = {
      root: { premise: "A cause can fail." },
      regions: [{ title: "Region 1", observation: "Region 1 is open." }],
      avenues: [],
      inquiries: [],
      regionFailures: 0,
      failed: [],
      settled: [],
    };
    let releaseContinue: (response: Response) => void = () => {};
    let calls = 0;
    const pending = loadSessionBranchField(input, {
      fetchImpl: (_url, init) => {
        calls += 1;
        const body = JSON.parse(String(init?.body)) as { phase?: string };
        if (body.phase === "continue") {
          return new Promise<Response>((resolve) => {
            releaseContinue = resolve;
          });
        }
        return Promise.resolve(
          new Response(JSON.stringify({ model: openingModel, continuation, done: false }), { status: 200 }),
        );
      },
    });
    const seen: number[] = [];
    subscribeSessionBranchField(sessionBranchFieldRequestKey(input), (entry) => {
      seen.push(entry.model?.branches.length ?? 0);
    });
    const ready = await pending;
    expect(ready.ok).toBe(true);
    if (ready.ok) expect(ready.model.branches).toHaveLength(2);
    expect(calls).toBe(2);
    expect(seen).toContain(2);
    releaseContinue(
      new Response(
        JSON.stringify({
          model: { ...openingModel, branches: [...openingModel.branches, { id: "r2" }] },
          done: true,
        }),
        { status: 200 },
      ),
    );
    await vi.waitFor(() => {
      expect(seen).toContain(3);
    });
    expect(calls).toBe(2);
    const cached = readSessionBranchFieldCache(sessionBranchFieldRequestKey(input));
    expect(cached?.model?.branches).toHaveLength(3);
  });
});

function sliceBetween(source: string, start: string, end: string): string {
  const at = source.indexOf(start);
  const until = source.indexOf(end, at + start.length);
  return source.slice(at, until === -1 ? source.length : until);
}
