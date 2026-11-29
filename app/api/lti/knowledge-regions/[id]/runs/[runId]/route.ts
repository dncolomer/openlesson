import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireLtiOrgOwner } from "@/lib/lti/launch-auth";
import { getAgentKnowledgeRegionRun } from "@/lib/pow-api/agent-knowledge-region-management";
import { DASHBOARD_KNOWLEDGE_REGION_FILE_PATH } from "@/lib/regions/knowledge-region-view";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string; runId: string }>;
}

export async function GET(req: NextRequest, { params }: RouteProps) {
  void req;
  try {
    const auth = await requireLtiOrgOwner();
    if ("error" in auth) return auth.error;
    const { id, runId } = await params;
    const payload = await getAgentKnowledgeRegionRun({
      ownerUserId: auth.ownerUserId,
      knowledgeRegionId: id,
      runId,
      organizationId: auth.organizationId,
      filePath: DASHBOARD_KNOWLEDGE_REGION_FILE_PATH,
    });
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load run";
    const status = /not found/i.test(message) ? 404 : 400;
    return jsonError(status, message);
  }
}
