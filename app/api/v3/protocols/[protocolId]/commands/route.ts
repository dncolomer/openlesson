import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, errorResponse } from "@/lib/pow-api/auth";
import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { requireAgentRequestOrganization } from "@/lib/organization/request-organization";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseProblemCommandsConfig } from "@/lib/extended-commands";
import { commandCohortTable, commandReviewCsv, commandReviewRows } from "@/lib/extended-commands/review";
import { listCommandTracesForSessions } from "@/lib/extended-commands/trace";
import { parsePageLimit } from "@/lib/api/cursor-page";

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
  const url = new URL(req.url);
  const limit = parsePageLimit(url.searchParams.get("limit"));
  const cursor = String(url.searchParams.get("cursor") || "").trim();
  const admin = isSupabaseAdminConfigured() ? createAdminClient() : null;
  let sessionQuery = admin
    ? admin
        .from("sessions")
        .select("id, identity, metadata")
        .eq("kind", "verify")
        .eq("verify_flow_id", protocol.id)
        .order("id", { ascending: true })
        .limit(limit + 1)
    : null;
  if (sessionQuery && cursor) sessionQuery = sessionQuery.gt("id", cursor);
  const { data: sessionRows } = sessionQuery
    ? await sessionQuery
    : { data: [] as Array<Record<string, unknown>> };
  const loaded = sessionRows || [];
  const hasMore = loaded.length > limit;
  const pageRows = hasMore ? loaded.slice(0, limit) : loaded;
  const records = listCommandTracesForSessions(pageRows);
  const rows = commandReviewRows(records, config);
  const nextCursor = hasMore ? String(pageRows[pageRows.length - 1]?.id || "") || null : null;
  const format = url.searchParams.get("format");
  if (format === "csv") {
    return new NextResponse(commandReviewCsv(rows), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${protocol.id}-commands.csv"`,
        "x-next-cursor": nextCursor || "",
      },
    });
  }
  return NextResponse.json({
    activity_id: protocol.id,
    protocol_id: protocol.id,
    commands: config,
    invocations: rows,
    cohort: commandCohortTable(rows),
    next_cursor: nextCursor,
    limit,
  });
}
