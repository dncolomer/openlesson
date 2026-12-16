import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { encodeLaunchCookie, launchCookieOptions } from "@/lib/lti/cookie";
import { enforceLaunchConsumeLimit } from "@/lib/api/public-rate-limit";
import { consumeSignedLaunch } from "@/lib/signed-launch/consume";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const limited = await enforceLaunchConsumeLimit(req);
    if (limited) return limited;
    const { token } = await context.params;
    const consumed = await consumeSignedLaunch({
      token: decodeURIComponent(token || ""),
    });
    if (!consumed.ok) return jsonError(consumed.status, consumed.message, consumed.code);
    const cookie = launchCookieOptions();
    const value = await encodeLaunchCookie(consumed.session);
    const response = NextResponse.redirect(new URL(consumed.redirectPath, req.url), 302);
    response.cookies.set(cookie.name, value, cookie);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Launch failed";
    return jsonError(500, message);
  }
}
