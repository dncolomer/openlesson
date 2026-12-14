import { CompactSign, compactVerify } from "jose";
import { ltiMacSecret } from "@/lib/lti/cookie";
import type { LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import type { LtiLaunchSession } from "@/lib/lti/session";
import { activityEditorUrl } from "@/lib/activity-editor/paths";
import { LTI_DEEP_LINK_PATH } from "@/lib/lti/tool-urls";

export {
  LTI_DEEP_LINK_HANDOFF_MESSAGE,
  catalogItemFields,
  deepLinkHandoffChannelName,
} from "@/lib/lti/handoff-protocol";

export const LTI_DEEP_LINK_EDITOR_PATH = `${LTI_DEEP_LINK_PATH}/editor`;
export const LTI_DEEP_LINK_HANDOFF_TTL_MS = 15 * 60 * 1000;
export const LTI_DEEP_LINK_HANDOFF_PURPOSE = "lti-dl-handoff";

export type LtiDeepLinkHandoffStatus = "open" | "complete" | "cancelled";

export type LtiDeepLinkHandoffRecord = {
  handoffId: string;
  launchId: string;
  organizationId: string;
  platformId: string;
  issuer: string;
  clientId: string;
  status: LtiDeepLinkHandoffStatus;
  item: LtiDeepLinkCatalogItem | null;
  expiresAt: string;
};

export type LtiDeepLinkHandoffToken = {
  purpose: typeof LTI_DEEP_LINK_HANDOFF_PURPOSE;
  handoffId: string;
  launchId: string;
  exp: number;
  session: LtiLaunchSession;
};

export function deepLinkEditorUrl(origin: string, token: string): string {
  const base = String(origin || "").replace(/\/$/, "");
  const params = new URLSearchParams({ handoff: token });
  return `${base}${LTI_DEEP_LINK_EDITOR_PATH}?${params.toString()}`;
}

export function deepLinkActivityEditorUrl(origin: string, draftToken: string): string {
  return activityEditorUrl(origin, draftToken);
}

export function isUsableDeepLinkLaunch(session: LtiLaunchSession | null): session is LtiLaunchSession {
  return Boolean(
    session?.instructor &&
      String(session.launchId || "").trim() &&
      String(session.organizationId || "").trim() &&
      session.deepLinking?.deep_link_return_url,
  );
}

export async function signDeepLinkHandoffToken(input: {
  session: LtiLaunchSession;
  handoffId: string;
  now?: number;
  ttlMs?: number;
}): Promise<string> {
  const now = input.now ?? Date.now();
  const ttlMs = input.ttlMs ?? LTI_DEEP_LINK_HANDOFF_TTL_MS;
  const payload: LtiDeepLinkHandoffToken = {
    purpose: LTI_DEEP_LINK_HANDOFF_PURPOSE,
    handoffId: input.handoffId,
    launchId: input.session.launchId,
    exp: Math.floor((now + ttlMs) / 1000),
    session: input.session,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return new CompactSign(bytes).setProtectedHeader({ alg: "HS256" }).sign(ltiMacSecret());
}

export async function verifyDeepLinkHandoffToken(
  token: string,
  now = Date.now(),
): Promise<LtiDeepLinkHandoffToken | null> {
  const value = String(token || "").trim();
  if (!value) return null;
  try {
    const { payload } = await compactVerify(value, ltiMacSecret());
    const parsed = JSON.parse(new TextDecoder().decode(payload)) as LtiDeepLinkHandoffToken;
    if (!parsed || parsed.purpose !== LTI_DEEP_LINK_HANDOFF_PURPOSE) return null;
    if (!String(parsed.handoffId || "").trim()) return null;
    if (!String(parsed.launchId || "").trim()) return null;
    if (!Number.isFinite(parsed.exp) || parsed.exp * 1000 <= now) return null;
    if (!isUsableDeepLinkLaunch(parsed.session)) return null;
    if (parsed.session.launchId !== parsed.launchId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function handoffTokenFromRequest(req: {
  headers: { get(name: string): string | null };
  nextUrl?: { searchParams: URLSearchParams };
}): string {
  const auth = String(req.headers.get("authorization") || "").trim();
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, "").trim();
  const header = String(req.headers.get("x-lti-handoff") || "").trim();
  if (header) return header;
  return String(req.nextUrl?.searchParams.get("handoff") || "").trim();
}
