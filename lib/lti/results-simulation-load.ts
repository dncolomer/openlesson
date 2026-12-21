import { jsonError } from "@/lib/api-error-envelope";
import { authorizeHostedResults, hostedResultsDoorFromSession } from "@/lib/lti/hosted-results-auth";
import { protocolInLaunchOrganization } from "@/lib/lti/resource-link";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { organizationAdminUserId, organizationMemberIds } from "@/lib/lti/store";
import {
  getRegionSimulationJob,
  jobMatchesOrganization,
  jobsPublicPayload,
  type RegionSimulationJobRow,
} from "@/lib/regions/region-simulation-jobs";
import { regionSimulationProgressOverall } from "@/lib/regions/region-simulation";
import { getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import type { LtiLaunchSession } from "@/lib/lti/session";
import type { NextResponse } from "next/server";

export function resultsSimulationJobPayload(job: RegionSimulationJobRow): Record<string, unknown> {
  const overall = regionSimulationProgressOverall(job.progress);
  return {
    ...jobsPublicPayload(job),
    done: overall.done,
    total: overall.total,
  };
}

export type ResultsSimulationContext = {
  session: LtiLaunchSession;
  flow: VerificationFlow;
  ownerUserId: string;
  organizationId: string;
};

export async function requireResultsSimulationContext(
  token: string,
): Promise<{ error: NextResponse } | ResultsSimulationContext> {
  const session = await readLtiLaunchSession();
  const door = hostedResultsDoorFromSession(session);
  const blocked = authorizeHostedResults(session, door);
  if (blocked) return { error: jsonError(blocked.status, blocked.message) };
  const live = session!;
  const publicToken = String(token || "").trim();
  if (!publicToken) return { error: jsonError(404, "Activity not found") };
  const flow = await getVerificationFlowByToken(publicToken);
  if (!flow) return { error: jsonError(404, "Activity not found") };
  const members = await organizationMemberIds(live.organizationId);
  if (
    !protocolInLaunchOrganization(flow, {
      organizationId: live.organizationId,
      memberIds: members,
    })
  ) {
    return { error: jsonError(403, "Activity is not in this organization") };
  }
  const ownerUserId =
    (await organizationAdminUserId(live.organizationId)) || String(flow.ownerUserId || "").trim();
  if (!ownerUserId) return { error: jsonError(400, "Organization has no owner") };
  return {
    session: live,
    flow,
    ownerUserId,
    organizationId: live.organizationId,
  };
}

export async function requireResultsSimulationJob(
  token: string,
  jobId: string,
): Promise<{ error: NextResponse } | (ResultsSimulationContext & { job: RegionSimulationJobRow })> {
  const ctx = await requireResultsSimulationContext(token);
  if ("error" in ctx) return ctx;
  const job = await getRegionSimulationJob(jobId);
  if (
    !job ||
    !jobMatchesOrganization(job, {
      userId: ctx.ownerUserId,
      organizationId: ctx.organizationId,
    })
  ) {
    return { error: jsonError(404, "Job not found") };
  }
  const planned = Array.isArray(job.plan.flows) ? job.plan.flows : [];
  if (!planned.some((row) => row.id === ctx.flow.id)) {
    return { error: jsonError(404, "Job not found") };
  }
  return { ...ctx, job };
}
