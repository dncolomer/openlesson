import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";
import { exampleAuthorUnsysModel } from "@/lib/author-unsys-model";
import type { FlowcfgProblemUncertaintyTree } from "@/lib/flowcfg-embeddings-api";
import {
  modelFromHostUncertaintyTree,
  presentUncertaintyTreeView,
  UNCERTAINTY_TREE_VIEW_EMPTY,
  UNCERTAINTY_TREE_VIEW_HINT,
  UNCERTAINTY_TREE_VIEW_TITLE,
  uncertaintyTreeApiPath,
} from "@/lib/uncertainty-tree-view";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat|cluster)\b/i;

function hostTree(
  tree: unknown,
  extras: Partial<FlowcfgProblemUncertaintyTree> = {},
): FlowcfgProblemUncertaintyTree {
  return {
    id: "utree_ready",
    problem_id: "rprob_stub_ready",
    tree_source: "generated",
    tree,
    host_response: { model_id: "flowcfg-v3-skill-d96", spend_usd: 0.2 },
    ...extras,
  };
}

describe("uncertainty tree view", () => {
  it("presents the host tree for display without embeddings internals", () => {
    const model = exampleAuthorUnsysModel("Medical test Bayes");
    const view = presentUncertaintyTreeView(hostTree(model));
    expect(view?.problemId).toBe("rprob_stub_ready");
    expect(view?.treeId).toBe("utree_ready");
    expect(view?.model.rootId).toBe(model.rootId);
    expect(view?.model.branches.length).toBeGreaterThan(1);
    expect(JSON.stringify(view)).not.toContain("host_response");
    expect(JSON.stringify(view)).not.toContain("tree_source");
    expect(JSON.stringify(view)).not.toContain("flowcfg");
    expect(JSON.stringify(view)).not.toContain("spend_usd");
    expect(uncertaintyTreeApiPath("rprob/stub")).toBe(
      "/api/lti/catalog/problems/rprob%2Fstub/uncertainty-tree",
    );
  });

  it("hydrates nested model payloads the host may wrap", () => {
    const model = exampleAuthorUnsysModel("Nested");
    const nested = modelFromHostUncertaintyTree({ model });
    expect(nested?.rootId).toBe(model.rootId);
    expect(presentUncertaintyTreeView(hostTree({ not: "a tree" }))).toBeNull();
  });

  it("shows a view-only panel on the professor editor and hides tree edit", () => {
    const html =
      renderToStaticMarkup(createElement(LtiDeepLinkPicker)) +
      renderToStaticMarkup(createElement(ActivityEditor));
    expect(html).toContain("data-uncertainty-tree-panel");
    expect(html).toContain(UNCERTAINTY_TREE_VIEW_TITLE);
    expect(html).toContain(UNCERTAINTY_TREE_VIEW_HINT);
    expect(html).toContain(UNCERTAINTY_TREE_VIEW_EMPTY);
    expect(html).toContain("data-uncertainty-tree-empty");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("answers_model_seed");
    expect(html).not.toContain("generate_unsys");
    expect(html).not.toMatch(/full privacy/i);
    expect(html).not.toContain("—");
    const editor = readFileSync("components/activity-editor/activity-editor.tsx", "utf8");
    expect(editor).toContain("UncertaintyTreePanel");
    expect(editor).toContain("View tree");
    expect(editor).toContain("data-uncertainty-tree-view-open");
    expect(editor).not.toContain("ensureProtocolAnswersModelSeed");
    expect(editor).not.toContain("requestFlowcfgUncertaintyModel");
    expect(editor).not.toContain("generate_protocol_unsys_seed");
    expect(editor).not.toContain("answersModelSeed");
    const panel = readFileSync("components/uncertainty-tree/uncertainty-tree-panel.tsx", "utf8");
    expect(panel).toContain("uncertaintyTreeApiPath");
    expect(panel).not.toMatch(/method:\s*["']POST["']/);
    const view = readFileSync("components/uncertainty-tree/uncertainty-tree-view.tsx", "utf8");
    expect(view).toContain("data-uncertainty-tree-readonly");
    expect(view).toContain("UncertaintyTreeFlow");
    expect(view).not.toContain("ProtocolUnsysSeedGraph");
    const flow = readFileSync("components/uncertainty-tree/uncertainty-tree-flow.tsx", "utf8");
    expect(flow).toContain("nodesDraggable={false}");
    expect(flow).toContain("nodesConnectable={false}");
    expect(flow).toContain("fitView");
    expect(flow).not.toMatch(/truncate/);
    expect(flow).not.toMatch(/openlesson/i);
    expect(flow).not.toMatch(BANNED);
    expect(flow).not.toContain("—");
    expect(readFileSync("lib/uncertainty-tree-flow.ts", "utf8")).not.toMatch(/openlesson/i);
    const route = readFileSync(
      "app/api/lti/catalog/problems/[id]/uncertainty-tree/route.ts",
      "utf8",
    );
    expect(route).toContain("export async function GET");
    expect(route).not.toContain("export async function POST");
    expect(route).toContain("getFlowcfgProblemUncertaintyTree");
    expect(route).not.toContain("requestFlowcfgUncertaintyModel");
    expect(readFileSync("lib/lti/deep-link-author.ts", "utf8")).toContain("answersModelSeed: null");
  });
});
