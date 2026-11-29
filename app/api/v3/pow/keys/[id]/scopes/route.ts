import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { updateOrgApiKeyScopes } from "@/lib/pow-api/agent-api-keys";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  const { id } = await params;
  const updated = await updateOrgApiKeyScopes({
    organizationId: org.organizationId,
    keyId: id,
    body,
  });
  if (updated instanceof NextResponse) return updated;
  return NextResponse.json(updated);
}
