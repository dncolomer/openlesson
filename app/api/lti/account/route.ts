import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { getAgentAccount, updateAgentAccount } from "@/lib/pow-api/agent-account";
import { isProtocolSettingsError } from "@/lib/organization/protocol-settings";

export const runtime = "nodejs";

async function requireInstructorOrg() {
  const session = await readLtiLaunchSession();
  if (!session) return { ok: false as const, response: jsonError(401, "No launch") };
  if (!session.instructor) {
    return { ok: false as const, response: jsonError(403, "Course staff only") };
  }
  const organizationId = String(session.organizationId || "").trim();
  if (!organizationId) {
    return { ok: false as const, response: jsonError(400, "Organization is required") };
  }
  return { ok: true as const, organizationId };
}

function accountError(error: unknown) {
  if (isProtocolSettingsError(error)) {
    return jsonError(error.status, error.message);
  }
  return jsonError(500, error instanceof Error ? error.message : "Could not update branding");
}

export async function GET() {
  const org = await requireInstructorOrg();
  if (!org.ok) return org.response;
  try {
    return NextResponse.json(await getAgentAccount(org.organizationId));
  } catch (error) {
    return accountError(error);
  }
}

export async function PATCH(req: NextRequest) {
  const org = await requireInstructorOrg();
  if (!org.ok) return org.response;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    return NextResponse.json(await updateAgentAccount(org.organizationId, body));
  } catch (error) {
    return accountError(error);
  }
}
