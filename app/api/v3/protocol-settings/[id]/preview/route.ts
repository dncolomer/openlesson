import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { getAppOrigin } from "@/lib/app-url";
import {
  mintProtocolSettingPreview,
  protocolSettingsErrorResponse,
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
    return NextResponse.json(
      await mintProtocolSettingPreview({
        origin: getAppOrigin(req),
        auth,
        organizationId: org.organizationId,
        id,
        body,
      }),
    );
  } catch (error) {
    return protocolSettingsErrorResponse(error);
  }
}
