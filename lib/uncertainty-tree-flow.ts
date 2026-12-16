/**
 * Dagre layout for the professor uncertainty tree viewer.
 * Presentation only. Does not change the tree model.
 */

import dagre from "@dagrejs/dagre";
import { Position } from "@xyflow/react";
import {
  AUTHOR_UNSYS_ROOT_COLOR,
  authorUnsysGraphEdges,
  authorUnsysRegionColor,
} from "@/lib/author-unsys-layout";
import type { SessionBranchModel } from "@/lib/session-branch-model";

export const UNCERTAINTY_TREE_FLOW_NODE_TYPE = "uncertainty-tree";

export type UncertaintyTreeFlowNodeData = {
  title: string;
  question: string;
  observation: string;
  isRoot: boolean;
  color: string;
};

export type UncertaintyTreeFlowNode = {
  id: string;
  type: typeof UNCERTAINTY_TREE_FLOW_NODE_TYPE;
  position: { x: number; y: number };
  data: UncertaintyTreeFlowNodeData;
  sourcePosition: Position.Right;
  targetPosition: Position.Left;
  style: { width: number; height: number };
  draggable: false;
  connectable: false;
  selectable: true;
};

export type UncertaintyTreeFlowEdge = {
  id: string;
  source: string;
  target: string;
  type: "smoothstep";
  label?: string;
  labelStyle: { fill: string; fontSize: number };
  labelBgStyle: { fill: string; fillOpacity: number };
  labelBgPadding: [number, number];
  style: { stroke: string; strokeWidth: number };
};

const CHAR_WIDTH = 7.1;
const LINE_HEIGHT = 18;
const PAD_X = 22;
const PAD_Y = 18;
const MIN_WIDTH = 168;
const MAX_WIDTH = 248;

export function measureUncertaintyTreeNode(title: string): { width: number; height: number } {
  const text = String(title || "").trim() || " ";
  const natural = Math.ceil(text.length * CHAR_WIDTH) + PAD_X;
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, natural));
  const usable = Math.max(1, width - PAD_X);
  const words = text.split(/\s+/).filter(Boolean);
  let lines = 1;
  let lineWidth = 0;
  for (const word of words) {
    const wordWidth = Math.max(word.length, 1) * CHAR_WIDTH;
    if (lineWidth === 0) {
      lineWidth = wordWidth;
      continue;
    }
    if (lineWidth + CHAR_WIDTH + wordWidth > usable) {
      lines += 1;
      lineWidth = wordWidth;
    } else {
      lineWidth += CHAR_WIDTH + wordWidth;
    }
  }
  return { width, height: lines * LINE_HEIGHT + PAD_Y };
}

export function layoutUncertaintyTreeFlow(model: SessionBranchModel): {
  nodes: UncertaintyTreeFlowNode[];
  edges: UncertaintyTreeFlowEdge[];
} {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: "LR",
    nodesep: 26,
    ranksep: 72,
    edgesep: 20,
    marginx: 36,
    marginy: 36,
  });

  const sizes = new Map<string, { width: number; height: number }>();
  for (const branch of model.branches) {
    const size = measureUncertaintyTreeNode(branch.title);
    sizes.set(branch.id, size);
    graph.setNode(branch.id, { ...size });
  }

  const treeEdges = authorUnsysGraphEdges(model);
  for (const edge of treeEdges) {
    graph.setEdge(edge.from, edge.to);
  }

  dagre.layout(graph);

  const nodes: UncertaintyTreeFlowNode[] = model.branches.map((branch) => {
    const size = sizes.get(branch.id) ?? measureUncertaintyTreeNode(branch.title);
    const laid = graph.node(branch.id);
    const isRoot = branch.id === model.rootId;
    const color = isRoot ? AUTHOR_UNSYS_ROOT_COLOR : authorUnsysRegionColor(model, branch.id);
    return {
      id: branch.id,
      type: UNCERTAINTY_TREE_FLOW_NODE_TYPE,
      position: {
        x: (laid?.x ?? 0) - size.width / 2,
        y: (laid?.y ?? 0) - size.height / 2,
      },
      data: {
        title: branch.title,
        question: branch.question,
        observation: branch.observation,
        isRoot,
        color,
      },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      style: { width: size.width, height: size.height },
      draggable: false,
      connectable: false,
      selectable: true,
    };
  });

  const prices = new Map<string, number>();
  for (const branch of model.branches) {
    for (const edge of branch.edges) {
      prices.set(`${branch.id}->${edge.toId}`, edge.price);
    }
  }

  const edges: UncertaintyTreeFlowEdge[] = treeEdges.map((edge) => {
    const price = prices.get(`${edge.from}->${edge.to}`);
    const target = nodes.find((node) => node.id === edge.to);
    return {
      id: `${edge.from}->${edge.to}`,
      source: edge.from,
      target: edge.to,
      type: "smoothstep",
      label: price == null ? undefined : String(price),
      labelStyle: { fill: "var(--utf-muted)", fontSize: 10 },
      labelBgStyle: { fill: "var(--utf-bg)", fillOpacity: 0.92 },
      labelBgPadding: [4, 3] as [number, number],
      style: {
        stroke: target?.data.color ?? AUTHOR_UNSYS_ROOT_COLOR,
        strokeWidth: 1.4,
      },
    };
  });

  return { nodes, edges };
}

export function nodeBoxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}
