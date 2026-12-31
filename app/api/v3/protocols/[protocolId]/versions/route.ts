import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { listAgentProtocolVersions } from "@/lib/pow-api/agent-protocol-journey";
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
    const versions = await listAgentProtocolVersions({
      organizationId: org.organizationId,
      embeddingsProblemId: protocol.embeddings_problem_id,
    });
    return NextResponse.json({
      activity_id: protocol.id,
      protocol_id: protocol.id,
      embeddings_problem_id: protocol.embeddings_problem_id,
      versions,
    });
  } catch (error) {
    return errorResponse(
      400,
      "validation_error",
      error instanceof Error ? error.message : "Failed to list versions",
    );
  }
}
