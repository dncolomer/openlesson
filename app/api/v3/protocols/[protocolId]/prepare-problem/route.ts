import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import {
  catalogProblemIdFromBody,
  prepareAgentProtocol,
  professorTraceFromBody,
} from "@/lib/pow-api/agent-protocol-journey";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";

export const runtime = "nodejs";
export const maxDuration = 300;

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
  const protocol = await getAgentProtocol(
    undefined,
    protocolId,
    String(auth.user_id || ""),
    org.organizationId,
  );
  if (!protocol) return errorResponse(404, "not_found", "Protocol not found");
  try {
    const prepared = await prepareAgentProtocol({
      protocol,
      catalogProblemId: catalogProblemIdFromBody(body),
      professorRaw: professorTraceFromBody(body),
      draftOnly: body.draft_only === true || body.draftOnly === true,
      correction: body.correction === true,
    });
    return NextResponse.json({ protocol_id: protocol.id, prepare_problem: prepared });
  } catch (error) {
    return errorResponse(
      400,
      "validation_error",
      error instanceof Error ? error.message : "Failed to prepare the problem",
    );
  }
}
