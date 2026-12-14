import { NextRequest, NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/app-url";
import { jsonError } from "@/lib/api-error-envelope";
import { readLtiFormBody } from "@/lib/lti/form-body";
import {
  cancelDeepLinkHandoff,
  createDeepLinkHandoff,
  getDeepLinkHandoff,
  handoffMatchesLaunch,
  publicHandoffState,
} from "@/lib/lti/handoff-store";
import { createActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import {
  deepLinkActivityEditorUrl,
  deepLinkHandoffChannelName,
  isUsableDeepLinkLaunch,
  signDeepLinkHandoffToken,
} from "@/lib/lti/handoff";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const session = await readLtiLaunchSession();
    if (!session?.instructor) return jsonError(403, "Instructor launch required");
    if (!isUsableDeepLinkLaunch(session)) {
      return jsonError(400, "Deep Linking return URL is missing");
    }
    const row = await createDeepLinkHandoff(session);
    const token = await signDeepLinkHandoffToken({ session, handoffId: row.handoffId });
    const minted = await createActivityEditorDraft({
      organizationId: session.organizationId,
      payload: {
        handoffToken: token,
        handoffId: row.handoffId,
        organizationId: session.organizationId,
        theme: session.theme ?? null,
      },
    });
    return NextResponse.json({
      handoffId: row.handoffId,
      token,
      draftToken: minted.token,
      url: deepLinkActivityEditorUrl(getAppOrigin(req), minted.token),
      channel: deepLinkHandoffChannelName(row.handoffId),
      expiresAt: row.expiresAt,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not open the editor";
    return jsonError(500, message);
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await readLtiLaunchSession();
    if (!session?.instructor) return jsonError(403, "Instructor launch required");
    const handoffId = String(req.nextUrl.searchParams.get("id") || "").trim();
    if (!handoffId) return jsonError(400, "Handoff id is required");
    const row = await getDeepLinkHandoff(handoffId);
    if (row && handoffMatchesLaunch(row, session)) {
      return NextResponse.json(publicHandoffState(row));
    }
    return NextResponse.json({ handoffId, status: "open", item: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read handoff";
    return jsonError(500, message);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await readLtiLaunchSession();
    if (!session?.instructor) return jsonError(403, "Instructor launch required");
    const body = await readLtiFormBody(req);
    const handoffId = String(body.id || req.nextUrl.searchParams.get("id") || "").trim();
    if (!handoffId) return jsonError(400, "Handoff id is required");
    const row = await getDeepLinkHandoff(handoffId);
    if (row && handoffMatchesLaunch(row, session)) {
      const cancelled = await cancelDeepLinkHandoff({
        handoffId,
        launchId: session.launchId,
      });
      if (cancelled) return NextResponse.json(publicHandoffState(cancelled));
    }
    return NextResponse.json({ handoffId, status: "cancelled", item: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not cancel handoff";
    return jsonError(500, message);
  }
}
