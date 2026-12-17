import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  acceptProductFlowPublish,
  emptyProductFlowDraft,
  parseGenerateProblemOnOpen,
  productFlowWizardCanAdvance,
} from "@/lib/product-flow";
import { applyVerificationCommand, emptyVerificationState } from "@/lib/protocols/verification-flow";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

const ARTIFACT = {
  name: "brief.pdf",
  mimeType: "application/pdf",
  fileId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
};

describe("generate problem from artifacts", () => {
  it("is gone; leftover files are not an authoring source", () => {
    expect(existsSync(join(ROOT, "lib/protocols/flow-problem-generate.ts"))).toBe(false);
    expect(parseGenerateProblemOnOpen("true")).toBe(true);
    expect(parseGenerateProblemOnOpen(false)).toBe(false);
    expect(
      productFlowWizardCanAdvance("author", {
        ...emptyProductFlowDraft(),
        name: "Decoder",
        artifacts: [ARTIFACT],
        generateProblemOnOpen: true,
      }),
    ).toBe(false);
    expect(
      acceptProductFlowPublish({
        ...emptyProductFlowDraft(),
        name: "Decoder",
        artifacts: [ARTIFACT],
        generateProblemOnOpen: true,
      }),
    ).toEqual({ ok: false, reason: "topic_required" });
  });

  it("keeps typed challenge and catalog-style topic publish", () => {
    const typed = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Decoder",
      challenge: "Decode a distance-5 chain",
      artifacts: [ARTIFACT],
      generateProblemOnOpen: true,
    });
    expect(typed.ok).toBe(true);
    if (!typed.ok) return;
    expect(typed.topic).toBe("Decode a distance-5 chain");
    expect(typed.challenge).toBe("Decode a distance-5 chain");
    expect(typed.artifacts).toEqual([]);
    expect(typed.generateProblemOnOpen).toBe(false);

    const created = applyVerificationCommand(emptyVerificationState(), {
      type: "create",
      ownerUserId: "owner-1",
      name: typed.name,
      topic: typed.topic,
      artifacts: typed.artifacts,
      generateProblemOnOpen: true,
      id: "vf-gen",
      publicToken: "vtok-gen",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.flow?.generateProblemOnOpen).toBe(false);
    expect(created.flow?.artifacts).toEqual([]);
  });

  it("does not wire persist through generate-on-open helpers", () => {
    expect(existsSync(join(ROOT, "components/product-flow/flow-problem-fields.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/product-flow/product-flow-wizard.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "app/api/dashboard/protocols/generate-problem/route.ts"))).toBe(
      false,
    );
    expect(read("lib/pow-api/agent-flow-management.ts")).toContain("generateProblemOnOpen: false");
    expect(read("lib/protocols/verification-flow-repository.ts")).toContain("generate_problem_on_open");
  });
});
