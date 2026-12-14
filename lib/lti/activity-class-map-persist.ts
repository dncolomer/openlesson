import {
  classMapNameForActivity,
  emptyLtiClassMapSpec,
  LTI_CLASS_MAP_MARKER,
  pickLtiActivityClassMap,
  type LtiClassMapRegionRow,
} from "@/lib/lti/activity-class-map";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { persistKnowledgeRegion } from "@/lib/regions/region-simulation-persistence";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

const REGION_SELECT =
  "id, name, description, created_at, subject_count, verify_flow_id, embedding_model_id";

function text(value: unknown): string {
  return String(value || "").trim();
}

export async function listLtiActivityClassMapRows(input: {
  flowId: string;
  ownerUserId?: string | null;
}): Promise<LtiClassMapRegionRow[]> {
  const flowId = text(input.flowId);
  if (!flowId || !isSupabaseAdminConfigured()) return [];
  const admin = createAdminClient();
  let query = admin.from("knowledge_regions").select(REGION_SELECT).eq("verify_flow_id", flowId);
  const owner = text(input.ownerUserId);
  if (owner) query = query.eq("owner_user_id", owner);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []) as LtiClassMapRegionRow[];
}

export async function ensureLtiActivityClassMap(input: {
  ownerUserId: string;
  organizationId: string;
  flow: Pick<VerificationFlow, "id" | "name">;
}): Promise<{ id: string | null; created: boolean }> {
  const ownerUserId = text(input.ownerUserId);
  const organizationId = text(input.organizationId);
  const flowId = text(input.flow.id);
  if (!ownerUserId || !flowId) return { id: null, created: false };
  const existing = pickLtiActivityClassMap(
    await listLtiActivityClassMapRows({ flowId, ownerUserId }),
  );
  if (existing) return { id: text(existing.id), created: false };
  const name = classMapNameForActivity(String(input.flow.name || ""));
  const persisted = await persistKnowledgeRegion({
    ownerUserId,
    name,
    description: LTI_CLASS_MAP_MARKER,
    spec: emptyLtiClassMapSpec(name),
    flowId,
    createdBy: ownerUserId,
    kind: "verification",
    organizationId,
  });
  return { id: persisted.id, created: Boolean(persisted.id) };
}
