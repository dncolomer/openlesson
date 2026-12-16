/**
 * Public, bookmarkable knowledge-region demos. Only slugs in this map are
 * served; every other slug or id is 404. Payloads are visual-only.
 */

import { ROOKMERE_ORGANIZATION_ID } from "@/lib/demo/rookmere-brand";
import { withRegionModelCentroids } from "@/lib/regions/region-model-centroids";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { overlayStoredReadingsOnRegion, storedReadingsBySessionEmbeddingId } from "@/lib/readings/stored-session-readings";
import { presentKnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";
import { listFlowEmbeddingsForOwner } from "@/lib/flow-embedding-store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import { FLOW_EMBEDDING_PATH_TEXT_MODEL_ID } from "@/lib/flow-embedding";
import type { DataStudioEmbeddingRow } from "@/lib/regions/knowledge-region-view";
import { presentPublicRegionDetails } from "@/lib/demo/public-region-visual";

export { ROOKMERE_ORGANIZATION_ID };
export {
  PUBLIC_DEMO_REGION_PATH_PREFIX,
  PUBLIC_DEMO_REGION_SLUGS,
  ROOKMERE_PUBLIC_REGION_ID,
  presentPublicRegionDetails,
  presentVisualRegionDetails,
  publicDemoRegionPath,
  publicRegionIdForSlug,
  publicRegionIdentity,
  type PublicDemoRegionSlug,
} from "@/lib/demo/public-region-visual";

const REGION_COLUMNS =
  "id, owner_user_id, organization_id, name, description, subject_count, subjects, created_at, embedding_model_id, centroid, cosine_threshold, mean_radius, verify_flow_id";

export async function loadPublicRegionDetails(
  regionId: string,
  slug: string,
): Promise<KnowledgeRegionDetails | null> {
  const id = String(regionId || "").trim();
  if (!id || !isSupabaseAdminConfigured()) return null;
  const admin = createAdminClient();
  const { data: loadedRow, error } = await admin
    .from("knowledge_regions")
    .select(REGION_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error || !loadedRow) return null;
  const [row] = await withRegionModelCentroids([loadedRow]);
  if (!row) return null;
  if (String(row.embedding_model_id || "") === FLOW_EMBEDDING_PATH_TEXT_MODEL_ID) {
    return null;
  }
  const ownerId = String(row.owner_user_id || "");
  if (!ownerId) return null;
  const { data: siblings } = await admin
    .from("knowledge_regions")
    .select(
      "id, name, description, owner_user_id, embedding_model_id, centroid, cosine_threshold, mean_radius, subject_count",
    )
    .eq("owner_user_id", ownerId);
  const stored = await listFlowEmbeddingsForOwner({
    ownerUserId: ownerId,
    flowKind: productFlowEmbeddingKind(),
  });
  const embeddings: DataStudioEmbeddingRow[] = stored.map((item) => ({
    id: item.id,
    owner_user_id: item.owner_user_id,
    flow_kind: item.flow_kind,
    flow_id: item.flow_id,
    run_id: item.run_id,
    identity: item.identity,
    vector: item.vector,
    raw: item.raw,
    embedding_model_id: item.embedding_model_id,
    created_at: item.created_at,
    source: item.source,
    link_label: item.link_label,
  }));
  const seedFlowId = String(row.verify_flow_id || "").trim();
  const ids = [
    seedFlowId,
    ...embeddings.map((item) => String(item.flow_id || "").trim()),
  ].filter(Boolean);
  const unique = [...new Set(ids)];
  const { data: flowRows } = unique.length
    ? await admin.from("verify_flows").select("id, name").in("id", unique)
    : { data: [] as Array<{ id: string; name: string }> };
  const flowNames: Record<string, string> = {};
  for (const flow of flowRows || []) {
    if (flow.id && flow.name) flowNames[String(flow.id)] = String(flow.name);
  }
  const details = presentKnowledgeRegionDetails({
    parent: row,
    clusters: await withRegionModelCentroids(siblings || []),
    embeddings,
    flowNames,
  });
  if (!details) return null;
  const readings = await storedReadingsBySessionEmbeddingId(embeddings.map((item) => item.id));
  return presentPublicRegionDetails(overlayStoredReadingsOnRegion(details, readings), slug);
}
