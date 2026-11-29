import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { deleteAgentProtocolLink } from "@/lib/pow-api/agent-flow-links";
import { protocolSettingsErrorResponse } from "@/lib/pow-api/agent-protocol-settings";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ protocolId: string; linkId: string }>;
}

export async function DELETE(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "protocols:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { protocolId, linkId } = await params;
  try {
    return NextResponse.json(
      await deleteAgentProtocolLink({
        auth,
        organizationId: org.organizationId,
        protocolId,
        linkId,
      }),
    );
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}
