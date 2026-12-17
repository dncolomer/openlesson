import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MCP_EVIDENCE_TOOLS } from "@/lib/pow-api/mcp-tools/evidence-tools";
import { AGENT_TOOL_SURFACE } from "@/lib/pow-api/agent-tool-surface";
import { FLOW_UNSYS_SEED_API_PATH } from "@/lib/api/agent-api-paths";
import { generateFlowUnsysSeedFromBody } from "@/lib/protocols/flow-unsys-generate";
import { parseFlowArtifacts } from "@/lib/protocols/flow-artifacts";
import { exampleAuthorUnsysModel } from "@/lib/author-unsys-model";
import { FLOW_AUTHORING_CREATE_SPEC } from "@/lib/flow-authoring-spec";
import {
  acceptProductFlowPublish,
  emptyProductFlowDraft,
} from "@/lib/product-flow";
import { serializeFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

const ARTIFACT = {
  name: "brief.pdf",
  mimeType: "application/pdf",
  fileId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
};

describe("public flow create/update matches the dashboard wizard", () => {
  it("MCP create_protocol and update_protocol accept wizard fields", () => {
    const create = MCP_EVIDENCE_TOOLS.find((tool) => tool.name === "create_protocol");
    const update = MCP_EVIDENCE_TOOLS.find((tool) => tool.name === "update_protocol");
    expect(create).toBeTruthy();
    expect(update).toBeTruthy();
    for (const tool of [create, update]) {
      const properties = tool?.inputSchema.properties ?? {};
      expect(properties).toHaveProperty("challenge");
      expect(properties).not.toHaveProperty("artifacts");
      expect(properties).not.toHaveProperty("files");
      expect(properties).toHaveProperty("exact_problem_on_canvas");
      expect(properties).not.toHaveProperty("generate_problem_on_open");
      expect(properties).toHaveProperty("opening_canvas_scene");
      expect(properties).toHaveProperty("reference_trace");
      expect(properties).toHaveProperty("professor_trace");
      expect(properties).toHaveProperty("professorTrace");
      expect(properties).toHaveProperty("referenceTrace");
      expect(JSON.stringify(properties.professor_trace)).toContain("Alias of reference_trace");
      expect(properties).toHaveProperty("catalog_problem_id");
      expect(properties).toHaveProperty("unsys_model_seed");
      expect(properties).toHaveProperty("uncertainty_model");
      expect(properties).toHaveProperty("generate_unsys");
      expect(properties).toHaveProperty("enforced_channels");
      expect(properties).toHaveProperty("duration_minutes");
      expect(properties).not.toHaveProperty("kind");
    }
    expect(create?.inputSchema.required).toEqual(["organization_id"]);
    expect(update?.inputSchema.required).toEqual(["organization_id", "protocol_id"]);
    expect(create?.inputSchema.properties).toHaveProperty("organization_id");
    expect(create?.description).toContain(FLOW_AUTHORING_CREATE_SPEC);
    expect(update?.description).toContain(FLOW_AUTHORING_CREATE_SPEC);
    const exactDoc = JSON.stringify(create?.inputSchema.properties.exact_problem_on_canvas || {});
    expect(exactDoc).toContain("Written Protocol Challenge source only");
    expect(read("lib/pow-api/mcp-tools/helpers.ts")).toContain("Do not send artifacts");
    expect(read("lib/pow-api/mcp-tools/helpers.ts")).toContain("opening_canvas_scene");
    expect(read("public/skill.md")).toContain("Do not send `artifacts`");
    expect(read("docs/PROOF_OF_WORK_API.md")).toContain("opening_canvas_scene");
    expect(read("lib/pow-api/agent-protocol-journey.ts")).toContain("body.professor_trace");
    expect(read("lib/pow-api/agent-protocol-journey.ts")).toContain("body.reference_trace");
    expect(read("lib/pow-api/agent-protocol-journey.ts")).toContain("body.professorTrace");
    expect(read("lib/pow-api/agent-protocol-journey.ts")).toContain("body.referenceTrace");
    const prepare = MCP_EVIDENCE_TOOLS.find((tool) => tool.name === "prepare_problem");
    expect(prepare?.inputSchema.properties).toHaveProperty("reference_trace");
    expect(prepare?.inputSchema.properties).toHaveProperty("professor_trace");
  });

  it("MCP and REST do not expose protocol file upload", () => {
    const names = AGENT_TOOL_SURFACE.map((tool) => tool.name);
    expect(names).not.toContain("upload_protocol_file");
    expect(names).toContain("prepare_problem");
    expect(names).not.toContain("generate_protocol_unsys_seed");
    expect(FLOW_UNSYS_SEED_API_PATH).toBe("/api/v3/protocols/unsys-seed");
    expect(existsSync(join(ROOT, "app/api/v3/protocols/files/route.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "app/api/v3/protocols/unsys-seed/route.ts"))).toBe(true);
    const dispatch = read("lib/pow-api/mcp-tools/dispatch.ts");
    expect(dispatch).not.toContain('name === "upload_protocol_file"');
    expect(dispatch).toContain('name === "generate_protocol_unsys_seed"');
  });

  it("createAgentFlow passes wizard fields into command apply", () => {
    const src = read("lib/pow-api/agent-flow-management.ts");
    expect(src).toContain("acceptProtocolPublish");
    expect(src).toContain("exactProblemOnCanvas: accepted.exactProblemOnCanvas");
    expect(src).toContain("generateProblemOnOpen: accepted.generateProblemOnOpen");
    expect(src).toContain("unsysModelSeed: accepted.unsysModelSeed");
    expect(src).toContain("enforcedChannels: accepted.enforcedChannels");
    expect(src).toContain("requireStudyCode: accepted.requireStudyCode");
    expect(src).not.toContain("resolveFlowArtifactsFromBody");
    expect(src).toContain("assertNoTreeAuthorship");
    expect(src).toContain("exact_problem_on_canvas");
    expect(src).toContain("enforced_channels");
    expect(src).toContain("unsys_model_seed");
  });

  it("publish still zeros Calibration channels and exact-problem", () => {
    const accepted = acceptProductFlowPublish({
      ...emptyProductFlowDraft("calibration"),
      name: "Priors",
      topic: "State the noise model",
      exactProblemOnCanvas: true,
      enforcedChannels: { audio: true },
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.exactProblemOnCanvas).toBe(true);
    expect(accepted.enforcedChannels).toEqual({
      audio: true,
    });
  });

  it("create_flow keeps Exact only on written topic and drops it on canvas", () => {
    const written = acceptProductFlowPublish({
      ...emptyProductFlowDraft("solve"),
      name: "Limits",
      topic: "epsilon-delta limits",
      exactProblemOnCanvas: true,
      artifacts: [ARTIFACT],
    });
    expect(written.ok).toBe(true);
    if (!written.ok) return;
    expect(written.exactProblemOnCanvas).toBe(true);
    expect(written.generateProblemOnOpen).toBe(false);
    expect(written.artifacts).toEqual([]);

    const leftoverFiles = acceptProductFlowPublish({
      ...emptyProductFlowDraft("solve"),
      name: "Decoder",
      artifacts: [ARTIFACT],
      generateProblemOnOpen: true,
      exactProblemOnCanvas: true,
    });
    expect(leftoverFiles.ok).toBe(false);

    const scene = serializeFlowOpeningCanvasScene({
      elements: [
        {
          id: "n1",
          type: "text",
          x: 0,
          y: 0,
          width: 80,
          height: 24,
          text: "Board",
          originalText: "Board",
          isDeleted: false,
        },
      ],
      appState: {},
      files: {},
    });
    const canvas = acceptProductFlowPublish({
      ...emptyProductFlowDraft("solve"),
      name: "Board flow",
      openingCanvasScene: scene,
      generateProblemOnOpen: true,
      artifacts: [ARTIFACT],
      exactProblemOnCanvas: true,
    });
    expect(canvas.ok).toBe(true);
    if (!canvas.ok) return;
    expect(canvas.openingCanvasScene).toEqual(scene);
    expect(canvas.generateProblemOnOpen).toBe(false);
    expect(canvas.exactProblemOnCanvas).toBe(false);
  });

  it("ignores leftover artifact pointers without uploading", async () => {
    expect(parseFlowArtifacts([ARTIFACT])).toEqual([]);
  });

  it("does not generate an Unsys seed unless generate_unsys is set", async () => {
    const omitted = await generateFlowUnsysSeedFromBody({
      kind: "solve",
      topic: "Decode a distance-5 chain",
    });
    expect(omitted).toBeNull();
    const seed = { model: exampleAuthorUnsysModel("Decode") };
    const passed = await generateFlowUnsysSeedFromBody({
      kind: "solve",
      topic: "Decode a distance-5 chain",
      unsys_model_seed: seed,
    });
    expect(passed?.model.rootId).toBe(seed.model.rootId);
  });
});
