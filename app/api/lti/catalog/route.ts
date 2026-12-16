import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { listReadyFlowcfgCatalogProblems } from "@/lib/flowcfg-embeddings-api";
import {
  catalogHostProblemsForPicker,
  catalogProtocolsForOrganization,
  catalogRegionsForOrganization,
} from "@/lib/lti/catalog";
import { readLtiInstructorSession } from "@/lib/lti/request-session";
import { organizationAdminUserId, organizationMemberIds } from "@/lib/lti/store";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { listVerificationFlowsForOwnerUserId } from "@/lib/protocols/verification-flow-repository";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function protocolsForOwners(ownerIds: readonly string[], organizationId: string) {
  const collected: VerificationFlow[] = [];
  for (const ownerId of ownerIds) {
    collected.push(...(await listVerificationFlowsForOwnerUserId(ownerId)));
  }
  return catalogProtocolsForOrganization(collected, organizationId);
}

export async function GET(req: NextRequest) {
  try {
    const session = await readLtiInstructorSession(req);
    if (!session?.instructor) return jsonError(403, "Instructor launch required");
    const members = await organizationMemberIds(session.organizationId);
    const adminId = await organizationAdminUserId(session.organizationId);
    const ownerIds = members.length ? members : adminId ? [adminId] : [];
    const protocols = await protocolsForOwners(ownerIds, session.organizationId);
    const { data: regions } = session.organizationId
      ? await createAdminClient()
          .from("knowledge_regions")
          .select("id, name, owner_user_id, organization_id")
          .eq("organization_id", session.organizationId)
          .order("created_at", { ascending: false })
      : { data: [] as Array<Record<string, unknown>> };
    const catalogProblems = catalogHostProblemsForPicker(await listReadyFlowcfgCatalogProblems());
    return NextResponse.json({
      protocols,
      catalogProblems,
      regions: catalogRegionsForOrganization(regions || [], session.organizationId),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load LTI catalog";
    return jsonError(500, message);
  }
}
