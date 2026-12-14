import { NextRequest, NextResponse } from "next/server";
import { jsonObjectSchema, parseJsonBody } from "@/lib/api/parse-body";
import { getAppOrigin } from "@/lib/app-url";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { createSignedLaunch } from "@/lib/signed-launch/create";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const result = await authenticateRequest(req, "protocols:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const parsed = await parseJsonBody(req, jsonObjectSchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const org = await requireAgentRequestOrganization(req, auth, body);
  if (!org.ok) return org.response;
  const created = await createSignedLaunch({
    organizationId: org.organizationId,
    origin: getAppOrigin(req),
    body,
  });
  if (!created.ok) {
    const code = created.status === 404 ? "not_found" : "validation_error";
    return errorResponse(created.status, code, created.message);
  }
  return NextResponse.json({ launch: created.launch }, { status: 201 });
}
