/**
 * Who may ask the embeddings host to prepare a session field.
 * Learn uses the owned session. Workspace Calibrate and Verification use the
 * TAP session. A public flow token is enough when there is no session row.
 * A hand-written professor seed is used instead when one is stored.
 */

export type SessionBranchPrepareInput = {
  enabled?: boolean;
  chapterTitle?: string | null;
  chapterBrief?: string | null;
  sessionId?: string | null;
  tapSessionId?: string | null;
  privateToken?: string | null;
  verificationToken?: string | null;
  entryQueryParams?: Record<string, string | string[]> | null;
  /** Client-only. A new chapter refetches even when the title text matches. */
  scope?: string | null;
};

export type SessionBranchPreparePlan =
  | { kind: "none" }
  | { kind: "missing-material" }
  | {
      kind: "verification";
      token: string;
      chapterTitle: string;
      chapterBrief: string;
    }
  | {
      kind: "learn";
      sessionId: string;
      chapterTitle: string;
      chapterBrief: string;
    }
  | {
      kind: "workspace";
      sessionId: string;
      tapSessionId: string;
      privateToken: string;
      entryQueryParams: Record<string, string | string[]>;
      chapterTitle: string;
      chapterBrief: string;
    };

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function stableParams(
  params: Record<string, string | string[]> | null | undefined,
): Record<string, string | string[]> {
  if (!params) return {};
  const out: Record<string, string | string[]> = {};
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) out[key] = value.trim();
    else if (Array.isArray(value)) {
      const items = value.map((item) => String(item).trim()).filter(Boolean);
      if (items.length) out[key] = items;
    }
  }
  return out;
}

export function planSessionBranchPrepare(
  input: SessionBranchPrepareInput | null | undefined,
): SessionBranchPreparePlan {
  if (!input || input.enabled === false) return { kind: "none" };
  const chapterTitle = text(input.chapterTitle);
  const chapterBrief = text(input.chapterBrief);
  if (!chapterTitle && !chapterBrief) return { kind: "missing-material" };

  const sessionId = text(input.sessionId);
  const tapSessionId = text(input.tapSessionId);
  const privateToken = text(input.privateToken);
  const verificationToken = text(input.verificationToken);
  const material = { chapterTitle, chapterBrief };
  const ownedLearn = Boolean(sessionId) && !tapSessionId && !privateToken;

  if (privateToken && !ownedLearn) {
    return {
      kind: "workspace",
      sessionId,
      tapSessionId,
      privateToken,
      entryQueryParams: stableParams(input.entryQueryParams),
      ...material,
    };
  }

  if (verificationToken) return { kind: "verification", token: verificationToken, ...material };

  if (sessionId) {
    return {
      kind: "learn",
      sessionId,
      ...material,
    };
  }

  if (tapSessionId) {
    return {
      kind: "workspace",
      sessionId,
      tapSessionId,
      privateToken,
      entryQueryParams: stableParams(input.entryQueryParams),
      ...material,
    };
  }

  return { kind: "none" };
}

/** JSON body for POST /api/verify/session/branch-model. Null when the call should wait. */
export function sessionBranchPrepareRequest(
  plan: SessionBranchPreparePlan,
): Record<string, unknown> | null {
  if (plan.kind === "none" || plan.kind === "missing-material") return null;
  const body: Record<string, unknown> = {
    chapterTitle: plan.chapterTitle,
    chapterBrief: plan.chapterBrief,
  };
  if (plan.kind === "verification") body.verificationToken = plan.token;
  else if (plan.kind === "learn") {
    body.sessionId = plan.sessionId;
  } else {
    if (plan.sessionId) body.sessionId = plan.sessionId;
    if (plan.tapSessionId) body.tapSessionId = plan.tapSessionId;
    if (plan.privateToken) body.privateToken = plan.privateToken;
    if (Object.keys(plan.entryQueryParams).length) body.entryQueryParams = plan.entryQueryParams;
  }
  return body;
}

/** Public flow token on the prepare plan, when the run is definition-backed. */
export function definitionFlowTokenFromPreparePlan(
  plan: SessionBranchPreparePlan,
): { kind: "verification"; token: string } | null {
  if (plan.kind === "verification") return { kind: "verification", token: plan.token };
  return null;
}

export function authorSeedSessionIdFromPreparePlan(
  plan: SessionBranchPreparePlan,
): string {
  if (plan.kind === "learn") return plan.sessionId;
  if (plan.kind === "workspace") return plan.sessionId;
  return "";
}

function uniqueLines(parts: readonly (string | null | undefined)[]): string[] {
  const out: string[] = [];
  for (const part of parts) {
    const line = typeof part === "string" ? part.trim() : "";
    if (line && !out.includes(line)) out.push(line);
  }
  return out;
}

/**
 * Learn opens one session-scoped field from `session.problem`.
 * A missing problem waits unless a fallback title is given. It does not
 * invent a chapter-plan title.
 */
export function learnSessionFieldInput(input: {
  sessionId?: string | null;
  problem?: string | null;
  fallbackTitle?: string | null;
}): SessionBranchPrepareInput | null {
  const sessionId = text(input.sessionId);
  const problem = text(input.problem);
  const chapterTitle = problem || text(input.fallbackTitle);
  if (!sessionId || !chapterTitle) return null;
  return {
    enabled: true,
    sessionId,
    chapterTitle,
    chapterBrief: problem || chapterTitle,
    scope: sessionId,
  };
}

/** Verification topic, in the same words the live boundary sends. */
export function verificationFieldPrepareInput(input: {
  workspaceTitle?: string | null;
  topics?: readonly { id?: string | null; title?: string | null; openingQuestion?: string | null }[] | null;
  topicId?: string | null;
  sessionId?: string | null;
  tapSessionId?: string | null;
  privateToken?: string | null;
  verificationToken?: string | null;
  entryQueryParams?: Record<string, string | string[]> | null;
}): SessionBranchPrepareInput {
  const topicId = text(input.topicId);
  const topic = (input.topics ?? []).find((row) => text(row?.id) === topicId);
  const chapterTitle = text(topic?.title) || text(input.workspaceTitle) || "This topic";
  return {
    enabled: true,
    chapterTitle,
    chapterBrief: uniqueLines([input.workspaceTitle, topic?.title, topic?.openingQuestion]).join("\n\n"),
    sessionId: input.sessionId,
    tapSessionId: input.tapSessionId,
    privateToken: input.privateToken,
    verificationToken: input.verificationToken,
    entryQueryParams: input.entryQueryParams,
    scope: topicId || "topic",
  };
}
