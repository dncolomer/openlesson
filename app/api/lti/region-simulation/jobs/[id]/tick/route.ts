import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireLtiOrgOwner } from "@/lib/lti/launch-auth";
import { bindLaunchSessionRegion } from "@/lib/lti/store";
import {
  getRegionSimulationJob,
  jobMatchesOrganization,
  jobsPublicPayload,
  tickRegionSimulationJob,
} from "@/lib/regions/region-simulation-jobs";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  void req;
  try {
    const auth = await requireLtiOrgOwner({ instructor: true });
    if ("error" in auth) return auth.error;
    const { id } = await params;
    const existing = await getRegionSimulationJob(id);
    if (
      !existing ||
      !jobMatchesOrganization(existing, {
        userId: auth.ownerUserId,
        organizationId: auth.organizationId,
      })
    ) {
      return jsonError(404, "Job not found");
    }
    const ticked = await tickRegionSimulationJob(id);
    await bindLaunchSessionRegion(auth.session, ticked.job.region_id);
    return NextResponse.json(jobsPublicPayload(ticked.job));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to tick job";
    return jsonError(500, message);
  }
}
