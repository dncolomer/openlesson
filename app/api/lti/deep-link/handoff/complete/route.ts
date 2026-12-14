import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { resolveDeepLinkSelection } from "@/lib/lti/deep-link-select";
import { readLtiFormBody } from "@/lib/lti/form-body";
import {
  completeDeepLinkHandoff,
  getDeepLinkHandoff,
  publicHandoffState,
} from "@/lib/lti/handoff-store";
import { handoffTokenFromRequest, verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const parsed = await verifyDeepLinkHandoffToken(handoffTokenFromRequest(req));
    if (!parsed?.session.instructor) return jsonError(403, "Instructor launch required");
    const row = await getDeepLinkHandoff(parsed.handoffId);
    if (!row || row.launchId !== parsed.launchId) return jsonError(404, "Handoff not found");
    if (row.status === "cancelled") return jsonError(409, "This editor session was cancelled");
    if (row.status === "complete" && row.item) {
      return NextResponse.json({ ...publicHandoffState(row), done: true });
    }
    const body = await readLtiFormBody(req);
    const selected = await resolveDeepLinkSelection(body, parsed.session.organizationId);
    if (!selected.ok) return jsonError(selected.status, selected.message);
    const next = await completeDeepLinkHandoff({
      handoffId: parsed.handoffId,
      launchId: parsed.launchId,
      organizationId: parsed.session.organizationId,
      item: selected.item,
    });
    if (!next) return jsonError(409, "Could not save the selection");
    return NextResponse.json({ ...publicHandoffState(next), done: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish in this tab";
    return jsonError(500, message);
  }
}
