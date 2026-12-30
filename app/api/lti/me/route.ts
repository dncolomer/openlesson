import { NextResponse } from "next/server";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { launchReturnFromSession } from "@/lib/signed-launch/partner-return";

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
      returnLabel: null,
      launchRole: null,
      audience: null,
    });
  }
  const partnerReturn = launchReturnFromSession(session);
  return NextResponse.json({
    identity: session.studyCode || session.identity,
    studyCode: session.studyCode || null,
    displayName: session.displayName,
    instructor: session.instructor,
    flowToken: session.flowToken || null,
    flowKind: session.flowKind || null,
    regionId: null,
    action: null,
    contextId: session.contextId,
    theme: session.theme || null,
    returnUrl: partnerReturn?.url || null,
    returnLabel: partnerReturn?.label || null,
    launchRole: session.signedLaunch?.role || null,
    audience: audienceFromSession(session),
  });
}
