import { SignJWT } from "jose";
import type { LtiSigningKey } from "@/lib/lti/keys";
import type { LtiAgsEndpoint } from "@/lib/lti/claims";
import {
  LTI_AGS_SCOPE_LINEITEM,
  LTI_AGS_SCOPE_SCORE,
} from "@/lib/lti/claims";
import {
  LTI_ACTIVITY_SCORE_MAXIMUM,
  LTI_AGS_TAG_AVERAGE,
  LTI_AGS_TAG_LATEST,
  LTI_AGS_TAG_PATH,
  LTI_UNSYS_SCORE_MAXIMUM,
  ltiActivityScoreGiven,
  ltiAgsComment,
  ltiAgsGradingProgress,
  ltiScaledAlignment,
  type LtiUnsysScoreSet,
} from "@/lib/lti/unsys-score";

/** Moodle Grade uses Submission Review when a line item declares this (same launch URL if url is omitted). */
export const LTI_AGS_SUBMISSION_REVIEW = { label: "Class overview" } as const;

export type LtiAgsLineItem = {
  id?: string;
  scoreMaximum: number;
  label: string;
  tag: string;
  resourceId?: string;
  resourceLinkId?: string;
  submissionReview?: { url?: string; label?: string };
};

export function buildUnsysLineItems(input: {
  flowName: string;
  resourceId?: string;
  resourceLinkId?: string;
}): LtiAgsLineItem[] {
  const resource = {
    resourceId: input.resourceId,
    resourceLinkId: input.resourceLinkId,
  };
  return [
    {
      scoreMaximum: LTI_UNSYS_SCORE_MAXIMUM,
      label: `${input.flowName} · Uncertain Systems (latest)`,
      tag: LTI_AGS_TAG_LATEST,
      submissionReview: { ...LTI_AGS_SUBMISSION_REVIEW },
      ...resource,
    },
    {
      scoreMaximum: LTI_UNSYS_SCORE_MAXIMUM,
      label: `${input.flowName} · Uncertain Systems (average)`,
      tag: LTI_AGS_TAG_AVERAGE,
      submissionReview: { ...LTI_AGS_SUBMISSION_REVIEW },
      ...resource,
    },
  ];
}

/** One line item for a new launch. Existing dual tags are not created again. */
export function buildPathAlignmentLineItem(input: {
  flowName: string;
  resourceId?: string;
  resourceLinkId?: string;
}): LtiAgsLineItem {
  return {
    scoreMaximum: LTI_ACTIVITY_SCORE_MAXIMUM,
    label: `${input.flowName} · Uncertain Systems`,
    tag: LTI_AGS_TAG_PATH,
    resourceId: input.resourceId,
    resourceLinkId: input.resourceLinkId,
    submissionReview: { ...LTI_AGS_SUBMISSION_REVIEW },
  };
}

export function buildAgsScore(input: {
  userId: string;
  scoreGiven: number | null;
  scoreMaximum?: number;
  comment?: string;
  activityProgress?: "Completed" | "InProgress" | "Initialized";
}): Record<string, unknown> {
  const timestamp = new Date().toISOString();
  const body: Record<string, unknown> = {
    userId: input.userId,
    timestamp,
    activityProgress: input.activityProgress || "Completed",
    gradingProgress: ltiAgsGradingProgress(input.scoreGiven),
  };
  if (input.scoreGiven != null && Number.isFinite(input.scoreGiven)) {
    body.scoreGiven = input.scoreGiven;
    body.scoreMaximum =
      input.scoreMaximum != null && Number.isFinite(input.scoreMaximum)
        ? input.scoreMaximum
        : LTI_UNSYS_SCORE_MAXIMUM;
  }
  if (input.comment) body.comment = input.comment;
  return body;
}

export function buildAgsActivityScore(input: {
  userId: string;
  scores: LtiUnsysScoreSet;
}): Record<string, unknown> {
  return buildAgsScore({
    userId: input.userId,
    scoreGiven: ltiActivityScoreGiven(input.scores.latest),
    scoreMaximum: LTI_ACTIVITY_SCORE_MAXIMUM,
    comment: ltiAgsComment(input.scores),
  });
}

export function agsScoresForUnsys(input: {
  userId: string;
  scores: LtiUnsysScoreSet;
}): { tag: string; body: Record<string, unknown> }[] {
  const comment = ltiAgsComment(input.scores);
  return [
    {
      tag: LTI_AGS_TAG_LATEST,
      body: buildAgsScore({
        userId: input.userId,
        scoreGiven: ltiScaledAlignment(input.scores.latest, LTI_UNSYS_SCORE_MAXIMUM),
        scoreMaximum: LTI_UNSYS_SCORE_MAXIMUM,
        comment,
      }),
    },
    {
      tag: LTI_AGS_TAG_AVERAGE,
      body: buildAgsScore({
        userId: input.userId,
        scoreGiven: ltiScaledAlignment(input.scores.average, LTI_UNSYS_SCORE_MAXIMUM),
        scoreMaximum: LTI_UNSYS_SCORE_MAXIMUM,
        comment,
      }),
    },
  ];
}

export function lineItemByTag(
  items: readonly { id?: string; tag?: string }[],
  tag: string,
): { id?: string; tag?: string } | null {
  return items.find((item) => item.tag === tag) || null;
}

export async function signAgsClientAssertion(input: {
  tokenUrl: string;
  clientId: string;
  privateKey: LtiSigningKey;
  kid?: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    sub: input.clientId,
  })
    .setProtectedHeader({ alg: "RS256", kid: input.kid, typ: "JWT" })
    .setIssuer(input.clientId)
    .setAudience(input.tokenUrl)
    .setIssuedAt(now)
    .setExpirationTime(now + 300)
    .setJti(`${now}-${Math.random().toString(36).slice(2)}`)
    .sign(input.privateKey);
}

export function agsTokenRequestBody(assertion: string, scopes?: string[]): URLSearchParams {
  const scope = (scopes?.length
    ? scopes
    : [LTI_AGS_SCOPE_LINEITEM, LTI_AGS_SCOPE_SCORE]
  ).join(" ");
  return new URLSearchParams({
    grant_type: "client_credentials",
    client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
    client_assertion: assertion,
    scope,
  });
}

export function agsLineItemsUrl(endpoint: LtiAgsEndpoint | null | undefined): string {
  return String(endpoint?.lineitems || "").trim();
}

export function agsResourceLineItemUrl(endpoint: LtiAgsEndpoint | null | undefined): string {
  return String(endpoint?.lineitem || "").trim();
}

/**
 * Scores endpoint for a line item. The spec appends `/scores` to the line item
 * URL path, before any query string (Moodle ids look like
 * `.../lineitems/3/lineitem?type_id=1`).
 */
export function agsScoresUrl(lineItemId: string): string {
  const raw = String(lineItemId || "").trim();
  const queryAt = raw.indexOf("?");
  const base = (queryAt === -1 ? raw : raw.slice(0, queryAt)).replace(/\/+$/, "");
  const query = queryAt === -1 ? "" : raw.slice(queryAt);
  return `${base}/scores${query}`;
}
