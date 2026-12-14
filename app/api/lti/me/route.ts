import { NextResponse } from "next/server";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export const runtime = "nodejs";

export async function GET() {
  const session = await readLtiLaunchSession();
  if (!session) {
    return NextResponse.json({
      identity: null,
      studyCode: null,
      displayName: null,
      instructor: false,
      flowToken: null,
      flowKind: null,
      regionId: null,
      action: null,
      contextId: null,
      theme: null,
      returnUrl: null,
      launchRole: null,
      audience: null,
    });
  }
  return NextResponse.json({
    identity: session.studyCode || session.identity,
    studyCode: session.studyCode || null,
    displayName: session.displayName,
    instructor: session.instructor,
    flowToken: session.flowToken || null,
    flowKind: session.flowKind || null,
    regionId: session.regionId || null,
    action: session.action || null,
    contextId: session.contextId,
    theme: session.theme || null,
    returnUrl: session.signedLaunch?.returnUrl || null,
    launchRole: session.signedLaunch?.role || null,
    audience: audienceFromSession(session),
  });
}
