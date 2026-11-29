import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import {
  deleteAgentProtocolSettingAsset,
  protocolSettingsErrorResponse,
  uploadAgentProtocolSettingAsset,
} from "@/lib/pow-api/agent-protocol-settings";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  const { id } = await params;
  try {
    const uploaded = await uploadAgentProtocolSettingAsset({
      organizationId: org.organizationId,
      id,
      body,
    });
    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  const { id } = await params;
  try {
    return NextResponse.json(
      await deleteAgentProtocolSettingAsset({
        organizationId: org.organizationId,
        id,
        url: body.url,
      }),
    );
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}
