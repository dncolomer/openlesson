import { NextRequest, NextResponse } from "next/server";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { pullSignedLaunchResult } from "@/lib/signed-launch/pull";
import { drainOutboundWebhooks } from "@/lib/signed-launch/webhook";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const result = await authenticateRequest(req, "launches:read");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const query = Object.fromEntries(req.nextUrl.searchParams.entries());
  const pulled = await pullSignedLaunchResult({
    organizationId: org.organizationId,
    query,
  });
  if (!pulled.ok) {
    const code = pulled.status === 400 ? "validation_error" : "not_found";
    return errorResponse(pulled.status, code, pulled.message);
  }
  void drainOutboundWebhooks().catch(() => undefined);
  return NextResponse.json({ result: pulled.result, runs: pulled.runs });
}
