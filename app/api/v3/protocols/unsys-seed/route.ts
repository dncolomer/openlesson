import { NextRequest, NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api/parse-body";
import { protocolUnsysSeedBodySchema } from "@/lib/schemas/protocols";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { TREE_AUTHORSHIP_REJECTED } from "@/lib/pow-api/agent-protocol-journey";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const result = await authenticateRequest(req, "protocols:write");
  if (result instanceof NextResponse) return result;
  const parsed = await parseJsonBody(req, protocolUnsysSeedBodySchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data as Record<string, unknown>;
  const org = await requireAgentRequestOrganization(req, result.auth, body);
  if (!org.ok) return org.response;
  void body;
  return errorResponse(400, "validation_error", TREE_AUTHORSHIP_REJECTED);
}
