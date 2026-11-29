import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/pow-api/auth";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { createOrgApiKey, listOrgApiKeys } from "@/lib/pow-api/agent-api-keys";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const listed = await listOrgApiKeys(org.organizationId);
  if (listed instanceof NextResponse) return listed;
  return NextResponse.json(listed);
}

export async function POST(req: NextRequest) {
  const result = await authenticateRequest(req, "org:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  const created = await createOrgApiKey({
    auth,
    organizationId: org.organizationId,
    body,
  });
  if (created instanceof NextResponse) return created;
  return NextResponse.json(created, { status: 201 });
}
