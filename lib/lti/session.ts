import {
  LTI_MESSAGE_SUBMISSION_REVIEW,
  type LtiAgsEndpoint,
  type LtiDeepLinkingSettings,
  type LtiMessageType,
  type LtiNrpsEndpoint,
} from "@/lib/lti/claims";
import type { LtiColorScheme } from "@/lib/lti/theme";
import type { LtiResourceTarget } from "@/lib/lti/resource-link";
import type { ProductFlowKind } from "@/lib/product-flow";
import type { SignedLaunchSessionExtras } from "@/lib/signed-launch/types";

export const LTI_LAUNCH_COOKIE = "us_lti_launch";

export type LtiLaunchSession = {
  launchId: string;
  platformId: string;
  organizationId: string;
  issuer: string;
  clientId: string;
  sub: string;
  identity: string;
  studyCode?: string;
  displayName: string;
  email: string;
  instructor: boolean;
  contextId: string;
  deploymentId: string;
  resourceLinkId: string;
  flowToken?: string;
  flowKind?: ProductFlowKind;
  regionId?: string;
  action?: "create_region";
  ags?: LtiAgsEndpoint | null;
  nrps?: LtiNrpsEndpoint | null;
  deepLinking?: LtiDeepLinkingSettings | null;
  theme?: LtiColorScheme;
  messageType?: LtiMessageType;
  /** Which issuer minted this cookie. */
  source?: "lti" | "signed";
  /** Present when this cookie was minted from a signed (non-LTI) launch. */
  signedLaunch?: SignedLaunchSessionExtras;
};

export function launchSessionFromTarget(
  session: LtiLaunchSession,
  target: LtiResourceTarget | null,
): LtiLaunchSession {
  if (!target) return session;
  if (target.kind === "flow") {
    return { ...session, flowToken: target.flowToken, flowKind: target.flowKind, action: undefined };
  }
  if (target.kind === "region") {
    return { ...session, regionId: target.regionId, action: undefined };
  }
  return { ...session, action: "create_region" };
}

export function protocolPublicPathForSession(session: LtiLaunchSession): string | null {
  const token = String(session.flowToken || "").trim();
  if (!token) return null;
  return `/a/${encodeURIComponent(token)}`;
}

export function ltiLearnerPreviewPath(token: string): string {
  const value = String(token || "").trim();
  return `/a/${encodeURIComponent(value)}?lti=1`;
}

export function ltiInstructorResultsPath(token: string): string {
  const value = String(token || "").trim();
  return `/results/${encodeURIComponent(value)}`;
}

export function personResultsPath(token: string, externalUserId: string): string {
  const value = String(token || "").trim();
  const person = String(externalUserId || "").trim();
  return `/results/${encodeURIComponent(value)}/people/${encodeURIComponent(person)}`;
}

/** Course staff (or Moodle Grade / submission review) open the class overview, never the learner canvas. */
export function ltiLaunchOpensClassOverview(session: LtiLaunchSession): boolean {
  return session.instructor === true || session.messageType === LTI_MESSAGE_SUBMISSION_REVIEW;
}

/** Resource-link and submission-review landings: staff see class results; learners keep the protocol. */
export function ltiResourceLinkRedirectPath(session: LtiLaunchSession): string | null {
  const token = String(session.flowToken || "").trim();
  if (!token) return null;
  if (ltiLaunchOpensClassOverview(session)) return ltiInstructorResultsPath(token);
  return `${protocolPublicPathForSession(session)}?lti=1`;
}

export function regionPathForSession(session: LtiLaunchSession): string | null {
  if (session.action === "create_region") return "/regions/new";
  const id = String(session.regionId || "").trim();
  if (!id) return null;
  return `/regions/${encodeURIComponent(id)}`;
}
