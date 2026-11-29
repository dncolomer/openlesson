import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireLtiOrgOwner } from "@/lib/lti/launch-auth";
import { loadKnowledgeRegionUncertaintyModel } from "@/lib/regions/knowledge-region-unsys";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteProps) {
  try {
    const auth = await requireLtiOrgOwner();
    if ("error" in auth) return auth.error;
    const { id } = await params;
    const candidateId = (req.nextUrl.searchParams.get("candidateId") || "").trim();
    const runId = (req.nextUrl.searchParams.get("runId") || "").trim();
    if (!candidateId) return jsonError(400, "candidateId is required");
    const loaded = await loadKnowledgeRegionUncertaintyModel({
      ownerUserId: auth.ownerUserId,
      knowledgeRegionId: id,
      candidateId,
      runId: runId || null,
      organizationId: auth.organizationId,
    });
    if (!loaded.ok) return jsonError(loaded.status, loaded.message);
    return NextResponse.json(loaded.payload);
  } catch (error) {
    return jsonError(
      500,
      error instanceof Error ? error.message : "Could not load uncertainty model",
    );
  }
}
