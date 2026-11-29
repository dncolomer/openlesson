import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import {
  createAgentProtocolSetting,
  listAgentProtocolSettings,
  protocolSettingsErrorResponse,
} from "@/lib/pow-api/agent-protocol-settings";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const result = await authenticateRequest(req, "org:read");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  try {
    return NextResponse.json(await listAgentProtocolSettings(org.organizationId));
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  try {
    const created = await createAgentProtocolSetting(org.organizationId, body);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}
