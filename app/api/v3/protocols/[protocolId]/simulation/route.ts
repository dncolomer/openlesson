import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { listAgentProtocolSimulation } from "@/lib/pow-api/agent-protocol-results";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ protocolId: string }>;
}

export async function GET(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "protocols:read");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { protocolId } = await params;
  const listed = await listAgentProtocolSimulation({
    organizationId: org.organizationId,
    protocolId,
    ownerUserId: String(auth.user_id || ""),
  });
  if (!listed.ok) {
    return errorResponse(listed.status, "not_found", listed.message);
  }
  return NextResponse.json(listed.body);
}
