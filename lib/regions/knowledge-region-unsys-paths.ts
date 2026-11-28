import type {
  SessionBranchModel,
  SessionBranchStatus,
} from "@/lib/session-branch-model";

export const DASHBOARD_KNOWLEDGE_REGION_UNSYS_PATH =
  "/api/dashboard/knowledge-regions";

export type UnsysWalkEdge = {
  to_id: string;
  price: number;
};

export type UnsysWalkHiddenState = {
  id: string;
  parent_id: string | null;
  title: string;
  question: string;
  observation: string;
  territory: string;
  depth: number;
  edges: UnsysWalkEdge[];
  visited: boolean;
  sequence: number | null;
};

export type UnsysWalkTree = {
  root_id: string;
  chapter_title: string;
  hidden_states: Array<Omit<UnsysWalkHiddenState, "visited" | "sequence">>;
};

export type UnsysWalkOverlay = {
  root_id: string;
  chapter_title: string;
  hidden_states: UnsysWalkHiddenState[];
  walk: string[];
};

export type KnowledgeRegionUncertaintyModelRender = {
  knowledge_region_id: string;
  candidate_id: string;
  observation_id: string | null;
  run_id: string | null;
  identity: string | null;
  reference: UnsysWalkTree;
  mapped: {
    sequence: string[];
    hidden_states: UnsysWalkTree["hidden_states"];
  };
  overlay: UnsysWalkOverlay;
};

export function walkSequenceNumbers(walk: readonly string[] | null | undefined): Map<string, number> {
  const numbers = new Map<string, number>();
  let n = 0;
  for (const raw of walk ?? []) {
    const id = typeof raw === "string" ? raw.trim() : "";
    if (!id || numbers.has(id)) continue;
    n += 1;
    numbers.set(id, n);
  }
  return numbers;
}

export function overlayToSessionBranchModel(
  overlay: UnsysWalkOverlay | null | undefined,
): SessionBranchModel | null {
  if (!overlay?.hidden_states.length) return null;
  const branches = overlay.hidden_states.map((state) => ({
    id: state.id,
    parentId: state.parent_id,
    title: state.title,
    question: state.question,
    territory: state.territory,
    observation: state.observation,
    depth: state.depth,
    status: "open" as SessionBranchStatus,
    edges: state.edges.map((edge) => ({ toId: edge.to_id, price: edge.price })),
  }));
  return {
    chapterTitle: overlay.chapter_title,
    rootId: overlay.root_id || branches[0]!.id,
    focusId: overlay.root_id || branches[0]!.id,
    step: 0,
    branches,
    boardNotes: [],
  };
}

export function dashboardKnowledgeRegionUncertaintyModelPath(
  regionId: string,
  query: { candidateId: string; runId?: string | null },
): string {
  const params = new URLSearchParams();
  params.set("candidateId", query.candidateId);
  const runId = typeof query.runId === "string" ? query.runId.trim() : "";
  if (runId) params.set("runId", runId);
  return `${DASHBOARD_KNOWLEDGE_REGION_UNSYS_PATH}/${encodeURIComponent(regionId)}/uncertainty-model?${params.toString()}`;
}
