export type LtiPublicLaunchLearner = {
  identity: string;
  displayName: string | null;
};

export function ltiPublicLaunchLearnerFromMe(input: {
  token: string;
  payload: {
    identity?: unknown;
    studyCode?: unknown;
    displayName?: unknown;
    flowToken?: unknown;
  };
}): LtiPublicLaunchLearner | null {
  const expected = String(input.token || "").trim();
  if (!expected) return null;
  if (String(input.payload.flowToken || "").trim() !== expected) return null;
  const identity = String(input.payload.studyCode || input.payload.identity || "").trim();
  if (!identity) return null;
  const displayName = String(input.payload.displayName || "").trim() || null;
  return { identity, displayName };
}

export async function ltiLearnerForPublicToken(
  token: string,
): Promise<LtiPublicLaunchLearner | null> {
  const expected = String(token || "").trim();
  if (!expected) return null;
  const response = await fetch("/api/lti/me");
  if (!response.ok) return null;
  const payload = (await response.json().catch(() => ({}))) as {
    identity?: string;
    studyCode?: string | null;
    displayName?: string | null;
    flowToken?: string | null;
  };
  return ltiPublicLaunchLearnerFromMe({ token: expected, payload });
}

export async function ltiIdentityForPublicToken(token: string): Promise<string | null> {
  const learner = await ltiLearnerForPublicToken(token);
  return learner?.identity ?? null;
}
