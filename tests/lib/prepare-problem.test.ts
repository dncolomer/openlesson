import { describe, expect, it } from "vitest";
import { prepareProblem } from "@/lib/prepare-problem";
import { resetVerificationFlowRepository, runVerificationCommand } from "@/lib/protocols/verification-flow-repository";

const PROFESSOR_RAW = {
  flowKind: "verify" as const,
  genModel: {
    chapterTitle: "PPV",
    rootId: "root",
    branches: [
      {
        id: "root",
        parentId: null,
        title: "PPV",
        question: "What is PPV?",
        territory: "ppv",
        observation: "PPV is open.",
        depth: 0,
        status: "open",
        edges: [],
      },
    ],
  },
  projectedPolicy: null,
  pow: [
    {
      type: "tool",
      tool_name: "canvas",
      tool_action: "canvas_document",
      timestamp_ms: 1,
      payload: "flowchart TB\n  a[\"note\"]",
    },
  ],
};

describe("prepare-problem", () => {
  it("creates a host problem, stores embeddings_problem_id, fetches the tree, and readies a labelled set", async () => {
    resetVerificationFlowRepository();
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-prep",
      organizationId: "org-prep",
      name: "Prepare me",
      topic: "A unique prepare-problem statement about Bayes.",
      publicToken: "prep-token-1",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    expect(created.flow.embeddingsProblemId ?? null).toBeNull();

    const ready = await prepareProblem({ flow: created.flow });
    expect(ready.status).toBe("ready");
    expect(ready.embeddingsProblemId).toMatch(/^rprob_/);
    expect(ready.referenceSource).toBe("generated");
    expect(ready.treeReady).toBe(true);
    expect(ready.labelledSetReady).toBe(true);

    const listed = await runVerificationCommand({
      type: "update",
      ownerUserId: "owner-prep",
      flowId: created.flow.id,
    });
    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    expect(listed.flow?.embeddingsProblemId).toBe(ready.embeddingsProblemId);
    expect(listed.flow?.answersModelSeed?.model?.branches?.length).toBeGreaterThan(0);
  });

  it("sends professor Path raw so the host marks reference_source professor", async () => {
    resetVerificationFlowRepository();
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-prep",
      organizationId: "org-prep",
      name: "Professor trace",
      topic: "A unique professor-trace statement.",
      publicToken: "prep-token-2",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const ready = await prepareProblem({ flow: created.flow, professorRaw: PROFESSOR_RAW });
    expect(ready.status).toBe("ready");
    expect(ready.referenceSource).toBe("professor");
  });
});
