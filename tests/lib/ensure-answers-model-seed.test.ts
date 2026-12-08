import { describe, expect, it, vi } from "vitest";
import { resetVerificationFlowRepository } from "@/lib/protocols/verification-flow-repository";
import { createLtiAuthoredProtocol } from "@/lib/lti/deep-link-author";
import { ensureProtocolAnswersModelSeed } from "@/lib/protocols/ensure-answers-model-seed";

vi.mock("@/lib/session-branch-model-generate", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/session-branch-model-generate")>();
  return {
    ...actual,
    generateSessionBranchOpening: vi.fn(async () => ({
      ok: true as const,
      model: {
        chapterTitle: "Medical test Bayes",
        rootId: "root",
        focusId: "root",
        step: 0,
        boardNotes: [],
        branches: [
          {
            id: "root",
            parentId: null,
            title: "Bayes",
            question: "What is PPV?",
            territory: "bayes",
            observation: "open",
            depth: 0,
            status: "open" as const,
            edges: [{ toId: "c1", price: 12 }],
          },
          {
            id: "c1",
            parentId: "root",
            title: "Prevalence",
            question: "What is prevalence?",
            territory: "prevalence",
            observation: "open",
            depth: 1,
            status: "open" as const,
            edges: [],
          },
        ],
      },
      continuation: null,
      done: true as const,
      embeddingsModelId: "um_test",
    })),
  };
});

describe("ensureProtocolAnswersModelSeed", () => {
  it("generates and stores a seed for a newly published protocol", async () => {
    resetVerificationFlowRepository();
    const created = await createLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-1",
      title: "Medical test Bayes",
      problem: "A test is 99% accurate. Prevalence is 0.5%. What is P(disease | positive)?",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.flow.answersModelSeed).toBeNull();
    const seed = await ensureProtocolAnswersModelSeed(created.flow.id);
    expect(seed?.model.rootId).toBe("root");
    expect(seed?.model.branches.length).toBeGreaterThan(0);
    const again = await ensureProtocolAnswersModelSeed(created.flow.id);
    expect(again?.model.rootId).toBe("root");
  });
});
