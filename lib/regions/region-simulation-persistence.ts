import type { CustomVerificationModelSpec } from "@/lib/knowledge-config";
import type { ProductFlowKind } from "@/lib/product-flow";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json, TableInsert } from "@/lib/supabase/database.types";
import { isMissingOrganizationIdColumn } from "@/lib/organization/membership";
import { loadActiveOrganizationId } from "@/lib/organization/membership-store";
import { saveRegionModelCentroid } from "@/lib/regions/region-model-centroids";

const supabaseConfigured = isSupabaseAdminConfigured;

export function knowledgeRegionWriteRow(input: {
  ownerUserId: string;
  description: string;
  spec: CustomVerificationModelSpec;
  flowId: string | null;
  kind: ProductFlowKind;
  createdBy?: string;
}): TableInsert<"knowledge_regions"> {
  return {
    owner_user_id: input.ownerUserId,
    name: input.spec.name,
    description: input.description,
    embedding_model_id: input.spec.embedding_model_id,
    dim: input.spec.dim,
    centroid: input.spec.centroid as unknown as Json,
    cohort_cohesion: input.spec.cohort_cohesion,
    mean_radius: input.spec.mean_radius,
    cosine_threshold: input.spec.cosine_threshold,
    subject_count: input.spec.subject_count,
    subjects: input.spec.subjects as unknown as Json,
    updated_at: new Date().toISOString(),
    ...(input.createdBy ? { created_by: input.createdBy } : {}),
    verify_flow_id: input.flowId,
  };
}

export async function persistKnowledgeRegion(input: {
  id?: string | null;
  ownerUserId: string;
  name: string;
  description: string;
  spec: CustomVerificationModelSpec;
  flowId: string | null;
  createdBy: string;
  kind: ProductFlowKind;
  organizationId?: string | null;
}): Promise<{ persisted: boolean; id: string | null }> {
  const existingId = String(input.id || "").trim();
  if (!supabaseConfigured()) {
    return { persisted: false, id: existingId || null };
  }
  const supabase = createAdminClient();
  if (existingId) {
    const { data: current } = await supabase
      .from("knowledge_regions")
      .select("embedding_model_id")
      .eq("id", existingId)
      .eq("owner_user_id", input.ownerUserId)
      .maybeSingle();
    const currentModel = String(current?.embedding_model_id || "").trim();
    // A region written in another model keeps that centroid on its row; the new
    // model's centroid is stored beside it.
    const keepRowCentroid = Boolean(currentModel) && currentModel !== input.spec.embedding_model_id;
    const full = knowledgeRegionWriteRow(input);
    const patch = keepRowCentroid
      ? {
          name: full.name,
          description: full.description,
          verify_flow_id: full.verify_flow_id,
          updated_at: full.updated_at,
        }
      : full;
    const { data, error } = await supabase
      .from("knowledge_regions")
      .update(patch)
      .eq("id", existingId)
      .eq("owner_user_id", input.ownerUserId)
      .select("id")
      .maybeSingle();
    if (error || !data?.id) {
      throw new Error(error?.message || "Failed to update knowledge region");
    }
    if (keepRowCentroid) await saveRegionModelCentroid(String(data.id), input.spec);
    return { persisted: true, id: String(data.id) };
  }
  const organizationId =
    String(input.organizationId || "").trim() ||
    (await loadActiveOrganizationId(supabase, input.ownerUserId));
  const row = {
    ...knowledgeRegionWriteRow({ ...input, createdBy: input.createdBy }),
    ...(organizationId ? { organization_id: organizationId } : {}),
  };
  let inserted = await supabase.from("knowledge_regions").insert(row).select("id").maybeSingle();
  if (inserted.error && organizationId && isMissingOrganizationIdColumn(inserted.error)) {
    const retry = { ...row };
    delete retry.organization_id;
    inserted = await supabase.from("knowledge_regions").insert(retry).select("id").maybeSingle();
  }
  if (inserted.error || !inserted.data?.id) {
    throw new Error(inserted.error?.message || "Failed to create knowledge region");
  }
  return { persisted: true, id: String(inserted.data.id) };
}

export async function deleteKnowledgeRegion(input: {
  id: string;
  ownerUserId: string;
}): Promise<void> {
  const id = String(input.id || "").trim();
  if (!id || !supabaseConfigured()) return;
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("knowledge_regions")
    .delete()
    .eq("id", id)
    .eq("owner_user_id", input.ownerUserId);
  if (error) throw new Error(error.message);
}
