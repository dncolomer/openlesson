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
