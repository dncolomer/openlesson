import { after, NextRequest, NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api/parse-body";
import { simulateRegionBodySchema } from "@/lib/schemas/regions";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import {
  simulateAgentKnowledgeRegion,
  type AgentSimulationSchedule,
} from "@/lib/pow-api/agent-knowledge-region-management";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { tickRegionSimulationJob } from "@/lib/regions/region-simulation-jobs";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RouteProps {
  params: Promise<{ id: string }>;
}

function scheduleTicks(schedule: AgentSimulationSchedule) {
  if (schedule.shouldContinue) after(() => tickRegionSimulationJob(schedule.jobId));
  const followUpJobId = schedule.followUpJobId;
  if (followUpJobId) after(() => tickRegionSimulationJob(followUpJobId));
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "knowledge-regions:write");
  if (result instanceof NextResponse) return result;
  const ownerUserId = String(result.auth.user_id || "").trim();
  if (!ownerUserId) return errorResponse(401, "auth_required", "Not authenticated");
  const { id } = await params;
  const parsed = await parseJsonBody(req, simulateRegionBodySchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, result.auth, body);
  if (!org.ok) return org.response;
  try {
    const created = await simulateAgentKnowledgeRegion(
      ownerUserId,
      id,
      body,
      org.organizationId,
    );
    if (created.kind === "job") {
      scheduleTicks(created.schedule);
      return NextResponse.json(created.job, { status: 202 });
    }
    return NextResponse.json(created);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to simulate knowledge region";
    const status = /not found/i.test(message) ? 404 : 400;
    return errorResponse(
      status,
      status === 404 ? "not_found" : "validation_error",
      message,
    );
  }
}
