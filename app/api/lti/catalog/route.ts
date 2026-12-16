import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { listReadyFlowcfgCatalogProblems } from "@/lib/flowcfg-embeddings-api";
import {
  catalogHostProblemsForPicker,
  catalogProtocolsForOrganization,
} from "@/lib/lti/catalog";
import { readLtiInstructorSession } from "@/lib/lti/request-session";
import { organizationAdminUserId, organizationMemberIds } from "@/lib/lti/store";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { listVerificationFlowsForOwnerUserId } from "@/lib/protocols/verification-flow-repository";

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
    const catalogProblems = catalogHostProblemsForPicker(await listReadyFlowcfgCatalogProblems());
    return NextResponse.json({
      protocols,
      catalogProblems,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load LTI catalog";
    return jsonError(500, message);
  }
}
