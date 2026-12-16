import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { getAgentAccount, updateAgentAccount } from "@/lib/pow-api/agent-account";
import { protocolSettingsErrorResponse } from "@/lib/pow-api/agent-protocol-settings";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const result = await authenticateRequest(req, "org:read");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  try {
    return NextResponse.json(await getAgentAccount(org.organizationId));
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}

export async function PATCH(req: NextRequest) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  try {
    return NextResponse.json(await updateAgentAccount(org.organizationId, body));
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}
