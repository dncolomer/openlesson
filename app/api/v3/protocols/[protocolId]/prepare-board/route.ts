import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { getAppOrigin } from "@/lib/app-url";
import { mintProtocolPrepareBoard } from "@/lib/pow-api/agent-flow-links";
import { protocolSettingsErrorResponse } from "@/lib/pow-api/agent-protocol-settings";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ protocolId: string }>;
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "protocols:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  const { protocolId } = await params;
  try {
    return NextResponse.json(
      await mintProtocolPrepareBoard({
        origin: getAppOrigin(req),
        auth,
        organizationId: org.organizationId,
        protocolId,
        body,
      }),
    );
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}
