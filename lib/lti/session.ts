import {
  LTI_MESSAGE_DEEP_LINKING,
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
import { LTI_DEEP_LINK_PATH } from "@/lib/lti/tool-urls";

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
  ags?: LtiAgsEndpoint | null;
  nrps?: LtiNrpsEndpoint | null;
  deepLinking?: LtiDeepLinkingSettings | null;
  theme?: LtiColorScheme;
  messageType?: LtiMessageType;
  /** Which issuer minted this cookie. */
  source?: "lti" | "signed";
  /** Present when this cookie was minted from a signed (non-LTI) launch. */
  signedLaunch?: SignedLaunchSessionExtras;
  /** Partner/LMS return for a Back button. Not a completion. */
  returnUrl?: string | null;
  returnLabel?: string | null;
};

export function launchSessionFromTarget(
  session: LtiLaunchSession,
  target: LtiResourceTarget | null,
): LtiLaunchSession {
  if (!target) return session;
  return { ...session, flowToken: target.flowToken, flowKind: target.flowKind };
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

export type HostedResultsDoor = "lti" | "signed";

export function hostedResultsGroupPath(token: string, door: HostedResultsDoor): string {
  const value = encodeURIComponent(String(token || "").trim());
  return door === "signed" ? `/results/${value}` : `/lti/results/${value}`;
}

export function hostedResultsPersonPath(
  token: string,
  externalUserId: string,
  door: HostedResultsDoor,
): string {
  return `${hostedResultsGroupPath(token, door)}/people/${encodeURIComponent(String(externalUserId || "").trim())}`;
}

/** LTI instructor and submission-review landings. */
export function ltiInstructorResultsPath(token: string): string {
  return hostedResultsGroupPath(token, "lti");
}

/** Signed-launch reviewer landings. */
export function signedReviewerResultsPath(token: string): string {
  return hostedResultsGroupPath(token, "signed");
}

/** Course staff (or Moodle Grade / Canvas LMS submission review) open the class view, never the learner canvas. */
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

/**
 * Where Moodle and Canvas LMS send people after `/lti/launch`.
 * Catalog problems only: never knowledge-region screens.
 */
export function ltiPostLaunchPath(session: LtiLaunchSession): string | null {
  if (session.messageType === LTI_MESSAGE_DEEP_LINKING) return LTI_DEEP_LINK_PATH;
  const protocolPath = ltiResourceLinkRedirectPath(session);
  if (protocolPath) return protocolPath;
  if (ltiLaunchOpensClassOverview(session)) return LTI_DEEP_LINK_PATH;
  return null;
}
