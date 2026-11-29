import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { revokeOrgApiKey } from "@/lib/pow-api/agent-api-keys";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function DELETE(req: NextRequest, { params }: RouteProps) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { id } = await params;
  const revoked = await revokeOrgApiKey({
    organizationId: org.organizationId,
    keyId: id,
  });
  if (revoked instanceof NextResponse) return revoked;
  return NextResponse.json(revoked);
}
