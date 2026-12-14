import { after, NextRequest, NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api/parse-body";
import { createRegionBodySchema } from "@/lib/schemas/regions";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import {
  createAgentKnowledgeRegion,
  listAgentKnowledgeRegions,
  type AgentSimulationSchedule,
} from "@/lib/pow-api/agent-knowledge-region-management";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { tickRegionSimulationJob } from "@/lib/regions/region-simulation-jobs";
import { paginateCollection } from "@/lib/api/cursor-page";

export const runtime = "nodejs";
export const maxDuration = 60;

function scheduleTicks(schedule: AgentSimulationSchedule) {
  if (schedule.shouldContinue) after(() => tickRegionSimulationJob(schedule.jobId));
  const followUpJobId = schedule.followUpJobId;
  if (followUpJobId) after(() => tickRegionSimulationJob(followUpJobId));
}

export async function GET(req: NextRequest) {
  const result = await authenticateRequest(req, "knowledge-regions:read");
  if (result instanceof NextResponse) return result;
  const ownerUserId = String(result.auth.user_id || "").trim();
  if (!ownerUserId) return errorResponse(401, "auth_required", "Not authenticated");
  const org = await requireAgentRequestOrganization(req, result.auth);
  if (!org.ok) return org.response;
  const knowledge_regions = await listAgentKnowledgeRegions(
    ownerUserId,
    org.organizationId,
  );
  const page = paginateCollection(knowledge_regions, req.nextUrl.searchParams);
  return NextResponse.json({
    knowledge_regions: page.page,
    regions: page.page,
    next_cursor: page.next_cursor,
    limit: page.limit,
  });
}

export async function POST(req: NextRequest) {
  const result = await authenticateRequest(req, "knowledge-regions:write");
  if (result instanceof NextResponse) return result;
  const ownerUserId = String(result.auth.user_id || "").trim();
  if (!ownerUserId) return errorResponse(401, "auth_required", "Not authenticated");
  const parsed = await parseJsonBody(req, createRegionBodySchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, result.auth, body);
  if (!org.ok) return org.response;
  try {
    const created = await createAgentKnowledgeRegion(
      ownerUserId,
      body,
      org.organizationId,
    );
    if (created.kind === "job") {
      scheduleTicks(created.schedule);
      return NextResponse.json(created.job, { status: 202 });
    }
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create knowledge region";
    const status = /not found/i.test(message) ? 404 : 400;
    return errorResponse(
      status,
      status === 404 ? "not_found" : "validation_error",
      message,
    );
  }
}
