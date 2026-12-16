import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { exampleAuthorUnsysModel } from "@/lib/author-unsys-model";
import {
  layoutUncertaintyTreeFlow,
  measureUncertaintyTreeNode,
  nodeBoxesOverlap,
} from "@/lib/uncertainty-tree-flow";
import {
  UNCERTAINTY_TREE_DETAIL_CLOSE,
  UNCERTAINTY_TREE_DETAIL_HINT,
  UNCERTAINTY_TREE_DETAIL_OBSERVATION,
  UNCERTAINTY_TREE_DETAIL_QUESTION,
} from "@/lib/uncertainty-tree-view";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat|cluster)\b/i;

describe("uncertainty tree flow layout", () => {
  it("places every node with a full visible title and no overlap", () => {
    const model = exampleAuthorUnsysModel("P(sick | +)");
    const { nodes, edges } = layoutUncertaintyTreeFlow(model);
    expect(nodes).toHaveLength(model.branches.length);
    expect(edges.length).toBe(model.branches.filter((branch) => branch.parentId).length);

    const seen = new Set<string>();
    for (const node of nodes) {
      const size = measureUncertaintyTreeNode(node.data.title);
      expect(node.style.width).toBe(size.width);
      expect(node.style.height).toBe(size.height);
      expect(node.data.title).toBe(model.branches.find((branch) => branch.id === node.id)?.title);
      expect(node.data.title.length).toBeGreaterThan(0);
      expect(node.draggable).toBe(false);
      expect(seen.has(node.id)).toBe(false);
      seen.add(node.id);
    }

    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        expect(
          nodeBoxesOverlap(
            { x: a.position.x, y: a.position.y, width: a.style.width, height: a.style.height },
            { x: b.position.x, y: b.position.y, width: b.style.width, height: b.style.height },
          ),
        ).toBe(false);
      }
    }

    const ids = new Set(nodes.map((node) => node.id));
    for (const edge of edges) {
      expect(ids.has(edge.source)).toBe(true);
      expect(ids.has(edge.target)).toBe(true);
    }
  });

  it("keeps professor-facing copy clean and hides embeddings internals", () => {
    const copy = [
      UNCERTAINTY_TREE_DETAIL_HINT,
      UNCERTAINTY_TREE_DETAIL_CLOSE,
      UNCERTAINTY_TREE_DETAIL_QUESTION,
      UNCERTAINTY_TREE_DETAIL_OBSERVATION,
    ].join("\n");
    expect(copy).not.toMatch(/openlesson/i);
    expect(copy).not.toMatch(BANNED);
    expect(copy).not.toContain("—");
    expect(copy).not.toContain("flowcfg");
    expect(copy).not.toContain("embedding");

    const view = readFileSync("components/uncertainty-tree/uncertainty-tree-view.tsx", "utf8");
    expect(view).not.toContain("ProtocolUnsysSeedGraph");
    expect(view).not.toMatch(/openlesson/i);
    expect(view).not.toMatch(BANNED);
    expect(view).not.toContain("—");
  });
});
