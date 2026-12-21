import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import {
  requireResultsSimulationJob,
  resultsSimulationJobPayload,
} from "@/lib/lti/results-simulation-load";
import { tickRegionSimulationJob } from "@/lib/regions/region-simulation-jobs";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RouteProps {
  params: Promise<{ token: string; id: string }>;
}

export async function POST(_req: NextRequest, { params }: RouteProps) {
  try {
    const { token, id } = await params;
    const ctx = await requireResultsSimulationJob(token, id);
    if ("error" in ctx) return ctx.error;
    const ticked = await tickRegionSimulationJob(id);
    return NextResponse.json(resultsSimulationJobPayload(ticked.job));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to tick job";
    return jsonError(500, message);
  }
}
