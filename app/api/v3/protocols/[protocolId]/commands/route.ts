import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseProblemCommandsConfig } from "@/lib/extended-commands";
import { commandCohortTable, commandReviewCsv, commandReviewRows } from "@/lib/extended-commands/review";
import { listCommandTracesForSessions } from "@/lib/extended-commands/trace";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ protocolId: string }> },
) {
  const result = await authenticateRequest(req, "protocols:read");
  if (result instanceof NextResponse) return result;
  const { auth } = result;
  const org = await requireAgentRequestOrganization(req, auth);
  if (!org.ok) return org.response;
  const { protocolId } = await context.params;
  const owner = String(auth.user_id || "").trim();
  const protocol = await getAgentProtocol(undefined, protocolId, owner, org.organizationId);
  if (!protocol) return errorResponse(404, "not_found", "Protocol not found");
  const config = parseProblemCommandsConfig(protocol.commands, { strict: false });
  const admin = isSupabaseAdminConfigured() ? createAdminClient() : null;
  const { data: sessionRows } = admin
    ? await admin
        .from("sessions")
        .select("id, identity, metadata")
        .eq("kind", "verify")
        .eq("verify_flow_id", protocol.id)
    : { data: [] as Array<Record<string, unknown>> };
  const records = listCommandTracesForSessions(sessionRows || []);
  const rows = commandReviewRows(records, config);
  const format = new URL(req.url).searchParams.get("format");
  if (format === "csv") {
    return new NextResponse(commandReviewCsv(rows), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${protocol.id}-commands.csv"`,
      },
    });
  }
  return NextResponse.json({
    protocol_id: protocol.id,
    commands: config,
    invocations: rows,
    cohort: commandCohortTable(rows),
  });
}
