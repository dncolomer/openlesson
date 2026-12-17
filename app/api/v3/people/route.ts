import { NextRequest, NextResponse } from "next/server";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { deletePersonData } from "@/lib/signed-launch/delete-person";
import { parseExternalUserId } from "@/lib/signed-launch/person-identity";

export const runtime = "nodejs";

export async function DELETE(req: NextRequest) {
  const result = await authenticateRequest(req, "launches:write");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const query = Object.fromEntries(req.nextUrl.searchParams.entries());
  const org = await requireAgentRequestOrganization(req, auth, query);
  if (!org.ok) return org.response;
  const externalUserId = parseExternalUserId(query);
  if (!externalUserId) {
    return errorResponse(400, "validation_error", "external_user_id is required");
  }
  const deleted = await deletePersonData({
    organizationId: org.organizationId,
    externalUserId,
  });
  return NextResponse.json(deleted);
}
