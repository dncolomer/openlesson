import { NextRequest, NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api/parse-body";
import { updateProtocolBodySchema } from "@/lib/schemas/protocols";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import {
  deleteAgentProtocol,
  getAgentProtocol,
  updateAgentProtocol,
} from "@/lib/pow-api/agent-flow-management";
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
  return NextResponse.json({ protocol });
}

export async function PATCH(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "protocols:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const { protocolId } = await params;
  const parsed = await parseJsonBody(req, updateProtocolBodySchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  try {
    const protocol = await updateAgentProtocol(
      auth,
      undefined,
      protocolId,
      body,
      org.organizationId,
    );
    return NextResponse.json({ protocol });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update protocol";
    const status = message === "Protocol not found." ? 404 : 400;
    return errorResponse(
      status,
      status === 404 ? "not_found" : "validation_error",
      message,
    );
  }
}

export async function DELETE(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "protocols:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { protocolId } = await params;
  try {
    const deleted = await deleteAgentProtocol(auth, protocolId, org.organizationId);
    return NextResponse.json(deleted);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete protocol";
    const status = message === "Protocol not found." ? 404 : 400;
    return errorResponse(
      status,
      status === 404 ? "not_found" : "validation_error",
      message,
    );
  }
}
