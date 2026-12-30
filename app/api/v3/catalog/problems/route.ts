import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { listAgentCatalogProblems } from "@/lib/pow-api/agent-protocol-journey";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const result = await authenticateRequest(req, "protocols:read");
  if (result instanceof NextResponse) return result;
  const org = await requireAgentRequestOrganization(req, result.auth);
  if (!org.ok) return org.response;
  try {
    const url = new URL(req.url);
    const tags = String(url.searchParams.get("tags") || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    const problems = await listAgentCatalogProblems({
      organizationId: org.organizationId,
      q: url.searchParams.get("q") || undefined,
      tags,
    });
    return NextResponse.json({ problems });
  } catch (error) {
    return errorResponse(
      400,
      "validation_error",
      error instanceof Error ? error.message : "Failed to list catalog problems",
    );
  }
}
