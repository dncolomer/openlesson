import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockGetFlowByToken, mockGenerateOpening, mockInferPolicy, mockEnsureSeed, mockAfter } =
  vi.hoisted(() => ({
    mockGetFlowByToken: vi.fn(),
    mockGenerateOpening: vi.fn(),
    mockInferPolicy: vi.fn(),
    mockEnsureSeed: vi.fn(async () => null),
    mockAfter: vi.fn((fn: () => void) => {
      fn();
    }),
  }));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: mockAfter };
});

vi.mock("@/lib/protocols/ensure-answers-model-seed", () => ({
  ensureProtocolAnswersModelSeed: mockEnsureSeed,
  protocolHasAnswersModelSeed: vi.fn(() => false),
}));

vi.mock("@/lib/protocols/verification-flow-repository", () => ({
  getVerificationFlowByToken: mockGetFlowByToken,
  getVerificationFlowById: vi.fn(async () => null),
}));

vi.mock("@/lib/session-branch-model-generate", () => ({
  generateSessionBranchOpening: mockGenerateOpening,
  continueSessionBranchModel: vi.fn(),
}));

vi.mock("@/lib/session-policy-infer-xai", () => ({
  inferSessionPolicyReply: mockInferPolicy,
  inferSessionGapReply: vi.fn(),
  suggestSessionPolicyReply: vi.fn(),
}));

import { POST as branchModelPost } from "@/app/api/verify/session/branch-model/route";
import { POST as policyInferPost } from "@/app/api/verify/session/policy-infer/route";

describe("/api/verify/session/branch-model and /api/verify/session/policy-infer", () => {
  beforeEach(() => {
    mockGetFlowByToken.mockReset();
    mockGenerateOpening.mockReset();
    mockInferPolicy.mockReset();
    mockEnsureSeed.mockReset();
    mockEnsureSeed.mockResolvedValue(null);
    mockAfter.mockClear();
  });

  it("returns 404 from branch-model when verification token is unknown", async () => {
    mockGetFlowByToken.mockResolvedValue(null);
    const req = new NextRequest("http://localhost/api/verify/session/branch-model", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        verificationToken: "unknown-tok",
        chapterTitle: "Limits",
        chapterBrief: "Prove limit uniqueness",
      }),
    });
    const res = await branchModelPost(req);
    expect(res.status).toBe(404);
  });

  it("returns a hand-written professor seed without calling the host", async () => {
    const seedModel = {
      chapterTitle: "Limits",
      rootId: "root",
      focusId: "root",
      step: 0,
      boardNotes: [],
      branches: [
        {
          id: "root",
          parentId: null,
          title: "Limits",
          question: "What is a limit?",
          territory: "limits",
          observation: "Limits are open.",
          depth: 0,
          status: "open",
          edges: [],
        },
      ],
    };
    mockGetFlowByToken.mockResolvedValue({
      id: "vf-seeded",
      topic: "Prove limit uniqueness",
      artifacts: [],
      exactProblemOnCanvas: true,
      openingCanvasScene: null,
      generateProblemOnOpen: false,
      answersModelSeed: { model: seedModel },
    });
    const req = new NextRequest("http://localhost/api/verify/session/branch-model", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        verificationToken: "vtok-seeded",
        chapterTitle: "Limits",
        chapterBrief: "Prove limit uniqueness",
      }),
    });
    const res = await branchModelPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.seeded).toBe(true);
    expect(body.done).toBe(true);
    expect(body.model.rootId).toBe("root");
    expect(mockGenerateOpening).not.toHaveBeenCalled();
  });

  it("waits for seed generation instead of generating on the first start request", async () => {
    mockGetFlowByToken.mockResolvedValue({
      id: "vf-1",
      topic: "Prove limit uniqueness",
      artifacts: [],
      exactProblemOnCanvas: true,
      openingCanvasScene: null,
      generateProblemOnOpen: false,
      answersModelSeed: null,
    });

    const req = new NextRequest("http://localhost/api/verify/session/branch-model", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        verificationToken: "vtok-1",
        chapterTitle: "Limits",
        chapterBrief: "Prove limit uniqueness",
        phase: "opening",
      }),
    });
    const res = await branchModelPost(req);
    expect(res.status).toBe(202);
    const body = await res.json();
    expect(body.preparing).toBe(true);
    expect(mockGenerateOpening).not.toHaveBeenCalled();
    expect(mockEnsureSeed).toHaveBeenCalledWith("vf-1");
  });

  it("runs policy inference for a valid verification token", async () => {
    mockGetFlowByToken.mockResolvedValue({ id: "vf-1", topic: "Limits" });
    mockInferPolicy.mockResolvedValue({
      ok: true,
      reply: JSON.stringify({ hiddenStateId: "r1", confidence: 0.9, line: "You checked epsilon." }),
    });

    const req = new NextRequest("http://localhost/api/verify/session/policy-infer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        verificationToken: "vtok-1",
        chapterTitle: "Limits",
        chapterBrief: "Prove limit uniqueness",
        phase: "infer",
        events: [{ action: "draw_text", prompt: "epsilon > 0" }],
        candidates: "r1: epsilon bound",
      }),
    });
    const res = await policyInferPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.reply).toContain("r1");
  });
});
