import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { resolveDeepLinkSelection } from "@/lib/lti/deep-link-select";
import { readLtiFormBody } from "@/lib/lti/form-body";
import { completeDeepLinkHandoff, publicHandoffState } from "@/lib/lti/handoff-store";
import { handoffTokenFromRequest, verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const parsed = await verifyDeepLinkHandoffToken(handoffTokenFromRequest(req));
    if (!parsed?.session.instructor) return jsonError(403, "Instructor launch required");
    const body = await readLtiFormBody(req);
    const selected = await resolveDeepLinkSelection(body, parsed.session.organizationId);
    if (!selected.ok) return jsonError(selected.status, selected.message);
    const cached = await completeDeepLinkHandoff({
      handoffId: parsed.handoffId,
      launchId: parsed.launchId,
      organizationId: parsed.session.organizationId,
      item: selected.item,
      session: parsed.session,
    });
    const state = cached
      ? publicHandoffState(cached)
      : { handoffId: parsed.handoffId, status: "complete" as const, item: selected.item };
    return NextResponse.json({ ...state, done: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish in this tab";
    return jsonError(500, message);
  }
}
