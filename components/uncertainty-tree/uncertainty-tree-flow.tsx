"use client";

import { useCallback, useEffect, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  layoutUncertaintyTreeFlow,
  UNCERTAINTY_TREE_FLOW_NODE_TYPE,
  type UncertaintyTreeFlowNodeData,
} from "@/lib/uncertainty-tree-flow";
import {
  UNCERTAINTY_TREE_DETAIL_CLOSE,
  UNCERTAINTY_TREE_DETAIL_HINT,
  UNCERTAINTY_TREE_DETAIL_OBSERVATION,
  UNCERTAINTY_TREE_DETAIL_QUESTION,
} from "@/lib/uncertainty-tree-view";
import type { SessionBranch, SessionBranchModel } from "@/lib/session-branch-model";

type TreeNode = Node<UncertaintyTreeFlowNodeData, typeof UNCERTAINTY_TREE_FLOW_NODE_TYPE>;

function UncertaintyTreeNode({ data, selected }: NodeProps<TreeNode>) {
  return (
    <div
      data-uncertainty-tree-node=""
      data-uncertainty-tree-node-root={data.isRoot ? "" : undefined}
      className={selected ? "ring-1 ring-white" : undefined}
      style={{
        width: "100%",
        height: "100%",
        borderColor: selected ? "var(--utf-fg)" : data.color,
      }}
    >
      <Handle type="target" position={Position.Left} />
      <p
        className={`text-[13px] leading-[1.35] ${data.isRoot ? "font-medium" : "font-normal"}`}
        style={{ color: selected ? "var(--utf-fg)" : data.color }}
      >
        {data.title}
      </p>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes: NodeTypes = {
  [UNCERTAINTY_TREE_FLOW_NODE_TYPE]: UncertaintyTreeNode,
};

const FIT_VIEW = { padding: "8%" as const, minZoom: 0.45, maxZoom: 1.15 };

function FitTreeViewport({ watch }: { watch: string }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ ...FIT_VIEW, duration: 180 });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [fitView, watch]);
  return null;
}

export function UncertaintyTreeFlow({
  model,
  selectedId,
  onSelect,
}: {
  model: SessionBranchModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const laid = useMemo(() => layoutUncertaintyTreeFlow(model), [model]);
  const nodes = useMemo(
    () =>
      laid.nodes.map((node) => ({
        ...node,
        selected: node.id === selectedId,
      })),
    [laid.nodes, selectedId],
  );
  const edges: Edge[] = laid.edges;

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: TreeNode) => {
      onSelect(node.id);
    },
    [onSelect],
  );

  const onPaneClick = useCallback(() => {
    onSelect(null);
  }, [onSelect]);

  return (
    <ReactFlowProvider>
      <ReactFlow<TreeNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable
        edgesFocusable={false}
        panOnDrag
        panOnScroll
        zoomOnScroll
        zoomOnPinch
        fitView
        fitViewOptions={FIT_VIEW}
        minZoom={0.4}
        maxZoom={2.4}
        className="h-full w-full"
        defaultEdgeOptions={{
          type: "smoothstep",
          animated: false,
        }}
      >
        <FitTreeViewport watch={`${selectedId ?? ""}:${nodes.length}`} />
        <Background
          variant={BackgroundVariant.Dots}
          gap={18}
          size={1}
          color="rgba(255,255,255,0.14)"
        />
        <Controls showInteractive={false} />
      </ReactFlow>
    </ReactFlowProvider>
  );
}

export function UncertaintyTreeDetail({
  branch,
  onClose,
}: {
  branch: SessionBranch;
  onClose: () => void;
}) {
  return (
    <aside
      className="flex w-full shrink-0 flex-col overflow-y-auto border-t border-[var(--utf-border)] bg-[var(--utf-panel)] p-4 sm:w-72 sm:border-l sm:border-t-0"
      data-uncertainty-tree-detail=""
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-medium leading-snug text-[var(--utf-fg)]">{branch.title}</h3>
        <button
          type="button"
          className="shrink-0 text-xs uppercase tracking-[0.12em] text-[var(--utf-muted)] hover:text-[var(--utf-fg)]"
          onClick={onClose}
          data-uncertainty-tree-detail-close=""
        >
          {UNCERTAINTY_TREE_DETAIL_CLOSE}
        </button>
      </div>
      {branch.question ? (
        <section className="mt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--utf-muted)]">
            {UNCERTAINTY_TREE_DETAIL_QUESTION}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--utf-fg)]">{branch.question}</p>
        </section>
      ) : null}
      {branch.observation ? (
        <section className="mt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--utf-muted)]">
            {UNCERTAINTY_TREE_DETAIL_OBSERVATION}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--utf-fg)]">{branch.observation}</p>
        </section>
      ) : null}
    </aside>
  );
}

export function UncertaintyTreeDetailHint() {
  return (
    <p
      className="pointer-events-none absolute left-3 top-3 z-10 max-w-[18rem] text-xs text-[var(--utf-muted)]"
      data-uncertainty-tree-detail-hint=""
    >
      {UNCERTAINTY_TREE_DETAIL_HINT}
    </p>
  );
}
