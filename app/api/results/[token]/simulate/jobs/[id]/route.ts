import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import {
  requireResultsSimulationJob,
  resultsSimulationJobPayload,
} from "@/lib/lti/results-simulation-load";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ token: string; id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteProps) {
  try {
    const { token, id } = await params;
    const ctx = await requireResultsSimulationJob(token, id);
    if ("error" in ctx) return ctx.error;
    return NextResponse.json(resultsSimulationJobPayload(ctx.job));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load job";
    return jsonError(500, message);
  }
}
