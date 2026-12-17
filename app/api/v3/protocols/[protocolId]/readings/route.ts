import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { getAgentProtocolClassReadings } from "@/lib/pow-api/agent-protocol-journey";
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
  const protocol = await getAgentProtocol(
    undefined,
    protocolId,
    String(auth.user_id || ""),
    org.organizationId,
  );
  if (!protocol) return errorResponse(404, "not_found", "Protocol not found");
  try {
    return NextResponse.json(
      await getAgentProtocolClassReadings({
        protocol,
        ownerUserId: String(auth.user_id || ""),
        organizationId: org.organizationId,
      }),
    );
  } catch (error) {
    return errorResponse(
      400,
      "validation_error",
      error instanceof Error ? error.message : "Failed to load class readings",
    );
  }
}
