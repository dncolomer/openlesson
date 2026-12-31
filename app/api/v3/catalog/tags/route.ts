import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { listAgentCatalogTags } from "@/lib/pow-api/agent-protocol-journey";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const result = await authenticateRequest(req, "protocols:read");
  if (result instanceof NextResponse) return result;
  const org = await requireAgentRequestOrganization(req, result.auth);
  if (!org.ok) return org.response;
  try {
    const tags = await listAgentCatalogTags({ organizationId: org.organizationId });
    return NextResponse.json({ tags });
  } catch (error) {
    return errorResponse(
      400,
      "validation_error",
      error instanceof Error ? error.message : "Failed to list tags",
    );
  }
}
