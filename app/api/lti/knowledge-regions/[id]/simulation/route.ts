import { after, NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { requireLtiOrgOwner } from "@/lib/lti/launch-auth";
import { simulateRegionBodySchema } from "@/lib/schemas/regions";
import {
  simulateAgentKnowledgeRegion,
  type AgentSimulationSchedule,
} from "@/lib/pow-api/agent-knowledge-region-management";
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
  try {
    const auth = await requireLtiOrgOwner({ instructor: true });
    if ("error" in auth) return auth.error;
    const { id } = await params;
    const parsed = await parseJsonBody(req, simulateRegionBodySchema);
    if (!parsed.ok) return parsed.response;
    const created = await simulateAgentKnowledgeRegion(
      auth.ownerUserId,
      id,
      parsed.data as Record<string, unknown>,
      auth.organizationId,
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
    return jsonError(status, message);
  }
}
