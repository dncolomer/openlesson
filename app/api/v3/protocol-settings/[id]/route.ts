import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import {
  deleteAgentProtocolSetting,
  getAgentProtocolSetting,
  protocolSettingsErrorResponse,
  updateAgentProtocolSetting,
} from "@/lib/pow-api/agent-protocol-settings";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "org:read");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { id } = await params;
  try {
    return NextResponse.json(await getAgentProtocolSetting(org.organizationId, id));
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}

export async function PATCH(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  const { id } = await params;
  try {
    return NextResponse.json(await updateAgentProtocolSetting(org.organizationId, id, body));
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { id } = await params;
  try {
    return NextResponse.json(await deleteAgentProtocolSetting(org.organizationId, id));
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}
