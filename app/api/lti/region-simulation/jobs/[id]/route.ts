import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireLtiOrgOwner } from "@/lib/lti/launch-auth";
import { bindLaunchSessionRegion } from "@/lib/lti/store";
import {
  getRegionSimulationJob,
  jobMatchesOrganization,
  jobsPublicPayload,
} from "@/lib/regions/region-simulation-jobs";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteProps) {
  void req;
  try {
    const auth = await requireLtiOrgOwner({ instructor: true });
    if ("error" in auth) return auth.error;
    const { id } = await params;
    const job = await getRegionSimulationJob(id);
    if (
      !job ||
      !jobMatchesOrganization(job, {
        userId: auth.ownerUserId,
        organizationId: auth.organizationId,
      })
    ) {
      return jsonError(404, "Job not found");
    }
    await bindLaunchSessionRegion(auth.session, job.region_id);
    return NextResponse.json(jobsPublicPayload(job));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load job";
    return jsonError(500, message);
  }
}
