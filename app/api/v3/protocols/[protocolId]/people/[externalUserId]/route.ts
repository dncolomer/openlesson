import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { getAgentProtocolPerson } from "@/lib/pow-api/agent-protocol-results";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ protocolId: string; externalUserId: string }>;
}

export async function GET(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "protocols:read");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { protocolId, externalUserId } = await params;
  const listed = await getAgentProtocolPerson({
    organizationId: org.organizationId,
    protocolId,
    externalUserId: decodeURIComponent(externalUserId),
    ownerUserId: String(auth.user_id || ""),
    version: req.nextUrl.searchParams.get("version"),
  });
  if (!listed.ok) {
    return errorResponse(listed.status, "not_found", listed.message);
  }
  return NextResponse.json(listed.body);
}
