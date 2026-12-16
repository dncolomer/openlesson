import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  acceptProductFlowPublish,
  acceptProtocolPublish,
  emptyProductFlowDraft,
  flowAuthoringSource,
  flowAuthorShowsCountdown,
  flowOwnedByUser,
  nextProductFlowWizardStep,
  parseExactProblemOnCanvas,
  parseProductFlowKind,
  previousProductFlowWizardStep,
  PRODUCT_FLOW_WIZARD_STEPS,
  PROTOCOL_CHALLENGE_LABEL,
  productFlowNewPath,
  productFlowEmbeddingKind,
  productFlowKindLabel,
  productFlowOwnerTitle,
  productFlowPagePath,
  productRegionEditPath,
  productFlowWizardCanAdvance,
} from "@/lib/product-flow";
import { exampleAuthorUnsysModel, authorUnsysSeedForPersist } from "@/lib/author-unsys-model";
import { applyVerificationCommand, emptyVerificationState } from "@/lib/protocols/verification-flow";
import {
  FLOW_UNSYS_EXPLAINER,
  FLOW_UNSYS_SCIENCE_HREF,
  FLOW_UNSYS_SEED_PATH,
  nextFlowUnsysSeed,
  parseFlowUnsysSeed,
  studentModelFromFlowSeed,
} from "@/lib/flow-unsys-seed";
import { serializeFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";
import {
  FLOW_COMPACT_GHOST_BTN,
  FLOW_COMPACT_PRIMARY_BTN,
  FLOW_DANGER_BTN,
  FLOW_PRIMARY_BTN,
} from "@/components/product-flow/product-flow-form";

const root = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

describe("product flow owner_user_id", () => {
  it("uses Protocol labels", () => {
    expect(productFlowKindLabel()).toBe("Protocol");
    expect(productFlowOwnerTitle()).toBe("Protocols");
    expect(productFlowEmbeddingKind()).toBe("verify");
    expect(parseProductFlowKind("solve")).toBeNull();
    expect(parseProductFlowKind("calibration")).toBeNull();
    expect(parseProductFlowKind("verification")).toBeNull();
    expect(PROTOCOL_CHALLENGE_LABEL).toBe("The Protocol Challenge");
    expect(parseExactProblemOnCanvas(true)).toBe(true);
    expect(parseExactProblemOnCanvas("true")).toBe(true);
    expect(parseExactProblemOnCanvas("1")).toBe(true);
    expect(parseExactProblemOnCanvas(false)).toBe(false);
    expect(parseExactProblemOnCanvas(undefined)).toBe(false);
    expect(parseProductFlowKind("practice")).toBeNull();
    expect(flowAuthorShowsCountdown()).toBe(true);
    expect(productFlowNewPath()).toBe("/");
    expect(productFlowPagePath("sf1")).toBe("/");
    expect(productRegionEditPath("r1")).toBe("/lti/regions/r1/edit");
  });

  it("accepts a publish draft without a workspace", () => {
    const draft = {
      ...emptyProductFlowDraft(),
      name: "Limits",
      challenge: "Limits",
      topic: "Limits",
    };
    const accepted = acceptProductFlowPublish(draft);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.name).toBe("Limits");
  });

  it("accepts a Protocol publish with name and The Protocol Challenge", () => {
    const missingTopic = {
      ...emptyProductFlowDraft(),
      name: "Limits practice",
    };
    expect(acceptProductFlowPublish(missingTopic)).toEqual({
      ok: false,
      reason: "topic_required",
    });
    expect(productFlowWizardCanAdvance("author", missingTopic)).toBe(false);
    const draft = {
      ...emptyProductFlowDraft(),
      name: "Limits practice",
      challenge: "epsilon-delta limits",
      topic: "epsilon-delta limits",
      questions: ["this question is ignored"],
    };
    expect(productFlowWizardCanAdvance("name", draft)).toBe(true);
    expect(productFlowWizardCanAdvance("author", draft)).toBe(true);
    const accepted = acceptProductFlowPublish(draft);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted).not.toHaveProperty("kind");
    expect(accepted.name).toBe("Limits practice");
    expect(accepted.topic).toBe("epsilon-delta limits");
    expect(accepted.challenge).toBe("epsilon-delta limits");
    const protocol = acceptProtocolPublish(draft);
    expect(protocol.ok).toBe(true);
    if (!protocol.ok) return;
    expect(protocol).not.toHaveProperty("kind");
    expect(protocol.challenge).toBe("epsilon-delta limits");
    expect(accepted.questions).toEqual(["epsilon-delta limits"]);
    expect(accepted.goal).toBe("epsilon-delta limits");
    expect(accepted.artifacts).toEqual([]);
    expect(accepted.exactProblemOnCanvas).toBe(false);
    expect(accepted.openingCanvasScene).toBeNull();
    expect(accepted.unsysModelSeed).toBeNull();
    expect(accepted.commands).toBeNull();
    const withCommands = acceptProtocolPublish({
      ...draft,
      commands: {
        version: 1,
        commands: [
          {
            name: "record_notes",
            label: "Record notes",
            handler: { kind: "record" },
            inputs: [{ type: "text", name: "note", label: "Note", required: true }],
          },
        ],
      },
    });
    expect(withCommands.ok).toBe(true);
    if (withCommands.ok) expect(withCommands.commands?.commands[0]?.name).toBe("record_notes");
  });

  it("advances authoring when artifacts generate the problem on open", () => {
    const draft = {
      ...emptyProductFlowDraft(),
      name: "Decoder",
      artifacts: [
        {
          name: "brief.pdf",
          mimeType: "application/pdf",
          xaiFileId: "file_aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
        },
      ],
      generateProblemOnOpen: true,
    };
    expect(productFlowWizardCanAdvance("author", draft)).toBe(true);
    const accepted = acceptProductFlowPublish(draft);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.generateProblemOnOpen).toBe(true);
    expect(accepted.topic).toBe("Decoder");
    expect(accepted.exactProblemOnCanvas).toBe(false);

    const implied = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Decoder",
      artifacts: [
        {
          name: "brief.pdf",
          mimeType: "application/pdf",
          xaiFileId: "file_aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
        },
      ],
    });
    expect(implied.ok).toBe(true);
    if (!implied.ok) return;
    expect(implied.generateProblemOnOpen).toBe(true);
  });

  it("keeps Exact problem on canvas on written problem text only", () => {
    const written = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Limits practice",
      topic: "epsilon-delta limits",
      exactProblemOnCanvas: true,
    });
    expect(written.ok).toBe(true);
    if (!written.ok) return;
    expect(flowAuthoringSource(written)).toBe("problem");
    expect(written.exactProblemOnCanvas).toBe(true);

    const fromFiles = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Decoder",
      artifacts: [
        {
          name: "brief.pdf",
          mimeType: "application/pdf",
          xaiFileId: "file_aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
        },
      ],
      generateProblemOnOpen: true,
      exactProblemOnCanvas: true,
    });
    expect(fromFiles.ok).toBe(true);
    if (!fromFiles.ok) return;
    expect(flowAuthoringSource(fromFiles)).toBe("artifacts");
    expect(fromFiles.exactProblemOnCanvas).toBe(false);
  });

  it("advances authoring when a prepared canvas is the problem", () => {
    const scene = serializeFlowOpeningCanvasScene({
      elements: [
        {
          id: "n1",
          type: "text",
          x: 0,
          y: 0,
          width: 120,
          height: 32,
          text: "Board-only problem",
          originalText: "Board-only problem",
          isDeleted: false,
        },
      ],
      appState: {},
      files: {},
    });
    const draft = {
      ...emptyProductFlowDraft(),
      name: "Board flow",
      openingCanvasScene: scene,
      exactProblemOnCanvas: true,
    };
    expect(productFlowWizardCanAdvance("author", draft)).toBe(true);
    expect(productFlowWizardCanAdvance("model", draft)).toBe(true);
    const accepted = acceptProductFlowPublish(draft);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.topic).toContain("Board-only problem");
    expect(flowAuthoringSource(accepted)).toBe("canvas");
    expect(accepted.exactProblemOnCanvas).toBe(false);
  });

  it("inserts an unsys model step between author and publish", () => {
    expect(PRODUCT_FLOW_WIZARD_STEPS).toEqual(["name", "author", "model", "channels", "publish"]);
    expect(nextProductFlowWizardStep("author")).toBe("model");
    expect(nextProductFlowWizardStep("model")).toBe("channels");
    expect(previousProductFlowWizardStep("publish")).toBe("channels");
    expect(previousProductFlowWizardStep("model")).toBe("author");
    const empty = emptyProductFlowDraft();
    expect(productFlowWizardCanAdvance("model", empty)).toBe(false);
    expect(
      productFlowWizardCanAdvance("model", {
        ...empty,
        name: "Limits",
        topic: "epsilon-delta limits",
      }),
    ).toBe(true);

    const seed = authorUnsysSeedForPersist({
      model: exampleAuthorUnsysModel("Limits"),
      embeddings_model_id: "um_limits",
    });
    expect(seed.embeddings_model_id).toBe("um_limits");
    expect(parseFlowUnsysSeed(seed)?.embeddings_model_id).toBe("um_limits");
    const accepted = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Limits practice",
      topic: "epsilon-delta limits",
      unsysModelSeed: seed,
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.unsysModelSeed?.model.rootId).toBe(seed.model.rootId);
    expect(studentModelFromFlowSeed(accepted.unsysModelSeed)?.rootId).toBe(seed.model.rootId);
    expect(nextFlowUnsysSeed(seed, undefined)?.model.rootId).toBe(seed.model.rootId);
    expect(nextFlowUnsysSeed(seed, null)).toBeNull();
    expect(parseFlowUnsysSeed(seed)?.model.rootId).toBe(seed.model.rootId);

    const verify = applyVerificationCommand(emptyVerificationState(), {
      type: "create",
      ownerUserId: "owner-1",
      name: "Limits",
      topic: "What is a limit?",
      publicToken: "vtok-unsys",
      unsysModelSeed: seed,
    });
    expect(verify.ok).toBe(true);
    if (!verify.ok) return;
    expect(verify.flow?.unsysModelSeed?.model.rootId).toBe(seed.model.rootId);

    expect(FLOW_COMPACT_PRIMARY_BTN).toContain("h-7");
    expect(FLOW_COMPACT_GHOST_BTN).toContain("h-7");
    expect(FLOW_UNSYS_SCIENCE_HREF).toBe("/science#science-unsys-model");
    expect(FLOW_UNSYS_EXPLAINER.reset.toLowerCase()).toContain("reset");
    expect(FLOW_UNSYS_EXPLAINER.question.toLowerCase()).toContain("question");
    expect(FLOW_UNSYS_EXPLAINER.observation.toLowerCase()).toContain("observation");
    const graph = read("components/ProtocolUnsysSeedGraph.tsx");
    expect(graph).toContain("{branch.title}");
    expect(graph).not.toContain("branch.question");
    expect(graph).not.toContain("branch.observation");
    expect(read("lib/protocols/flow-unsys-generate.ts")).toContain("generateAuthorUnsysSessionField");
    expect(FLOW_UNSYS_SEED_PATH).toBe("/api/v3/protocols/unsys-seed");
    const sql = read("supabase/archive/migrations-pre-20261128/20261116140000_flow_answers_model_seed.sql");
    expect(sql).toContain("verify_flows");
    expect(sql).toContain("answers_model_seed");
    const rename = read("supabase/migrations/20261216200000_rename_unsys_model_seed.sql");
    expect(rename).toContain("RENAME COLUMN answers_model_seed TO unsys_model_seed");
    expect(rename).toContain("unsys_model_seed");
  });

  it("sizes Save flow and Remove the same on flow details", () => {
    for (const token of [
      "inline-flex",
      "h-12",
      "items-center",
      "justify-center",
      "px-6",
      "text-sm",
      "font-medium",
    ]) {
      expect(FLOW_PRIMARY_BTN).toContain(token);
      expect(FLOW_DANGER_BTN).toContain(token);
    }
    expect(FLOW_DANGER_BTN).not.toContain("h-10");
    expect(FLOW_DANGER_BTN).not.toContain("text-xs");
    expect(FLOW_DANGER_BTN).not.toContain("px-4");
  });

  it("accepts a protocol from name + The Protocol Challenge without extra questions", () => {
    const verification = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Limits",
      topic: "What is a limit in epsilon-delta form?",
      questions: ["ignored extra question"],
    });
    expect(verification.ok).toBe(true);
    if (!verification.ok) return;
    expect(verification.topic).toBe("What is a limit in epsilon-delta form?");
    expect(verification.questions).toEqual(["What is a limit in epsilon-delta form?"]);

    const calibration = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Priors",
      goal: "",
      topic: "State the noise model before decoding",
      questions: [],
    });
    expect(calibration.ok).toBe(true);
    if (!calibration.ok) return;
    expect(calibration.goal).toBe("State the noise model before decoding");
    expect(calibration.topic).toBe("State the noise model before decoding");
    expect(calibration.questions).toEqual(["State the noise model before decoding"]);

    expect(
      acceptProductFlowPublish({
        ...emptyProductFlowDraft(),
        name: "Priors",
      }),
    ).toEqual({ ok: false, reason: "topic_required" });
  });

  it("treats owner_user_id as the ownership check", () => {
    expect(flowOwnedByUser({ ownerUserId: "user-1" }, "user-1")).toBe(true);
    expect(flowOwnedByUser({ ownerUserId: "user-1" }, "user-2")).toBe(false);
    expect(flowOwnedByUser({}, "user-1")).toBe(false);
  });

  it("writes owner_user_id on create and does not insert an owner workspace", () => {
    const route = read("app/api/v3/protocols/route.ts");
    expect(route).toContain("ownerUserId");
    expect(route).not.toContain("listCalibrationFlowsForOwnerUserId");
    expect(route).not.toContain("listSolveFlowsForOwnerUserId");
    expect(route).not.toContain("ensureProductFlowOwnerWorkspace");
    expect(route).not.toContain("listProductFlowWorkspaceIds");
    expect(route).not.toMatch(/from\("workspaces"\)[\s\S]{0,200}\.insert\(/);

    const productFlow = read("lib/product-flow.ts");
    expect(productFlow).toContain("flowOwnedByUser");
    expect(productFlow).not.toContain("productFlowOwnerWorkspaceKind");
    expect(productFlow).not.toContain("ensureProductFlowOwnerWorkspace");
    expect(existsSync(join(root, "lib/product-flow-owner.ts"))).toBe(false);
  });
});
