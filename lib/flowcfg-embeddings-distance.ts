/**
 * Product reference distance comes only from the embeddings host
 * POST /v1/problems/{id}/distance. This module stores that JSON, including
 * an `uncertainty_tree` section when the host returns one.
 *
 * Do not compute tree-mismatch or any local product distance here.
 */

export {
  postFlowcfgProblemDistance as requestFlowcfgProblemDistance,
  type FlowcfgProblemDistanceFail,
  type FlowcfgProblemDistanceOk,
  type FlowcfgProblemDistanceRequest,
} from "@/lib/flowcfg-embeddings-api";

export function distanceUncertaintyTreeSection(result: Record<string, unknown> | null | undefined): unknown {
  if (!result || typeof result !== "object") return null;
  return "uncertainty_tree" in result ? result.uncertainty_tree : null;
}

export function returnedReferenceEmbeddings(result: Record<string, unknown> | null | undefined): unknown {
  if (!result || typeof result !== "object") return null;
  if ("reference_embeddings" in result) return result.reference_embeddings;
  if (Array.isArray(result.distances)) return result.distances;
  return null;
}
