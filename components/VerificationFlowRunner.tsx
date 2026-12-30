"use client";

import { useEffect, useState } from "react";
import { TapScoreClient } from "@/components/VerifySessionClient";
import { ProductFlowIdentityForm } from "@/components/product-flow/product-flow-identity-form";
import { flowCountdownMinutes } from "@/lib/flow-countdown";
import { PROTOCOL_LABEL } from "@/lib/product-flow";
import type { TapStartingTopic } from "@/lib/verify-session/verify-session-brief";
import {
  parseProtocolLaunchIdentity,
  verificationQuestionStartingPrompt,
} from "@/lib/protocols/verification-flow";
import {
  DEFAULT_FLOW_ENFORCED_CHANNELS,
  parseFlowEnforcedChannels,
  type FlowEnforcedChannels,
} from "@/lib/flow-channels";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";
import { parseProblemCommandsConfig } from "@/lib/extended-commands/parse";
import type { ProblemCommandsConfig } from "@/lib/extended-commands/types";
import { ltiLearnerForPublicToken } from "@/lib/lti/auto-claim";
import { learnerCanvasDisplayName } from "@/lib/session-participant-identity";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { parseProductAudience, termsFor, type ProductAudience } from "@/lib/audience/terminology";
import type { LtiColorScheme } from "@/lib/lti/theme";
import { LaunchReturnButton } from "@/components/launch/launch-return-button";
import { OrgLogoProvider } from "@/components/session-view/canvas-org-logo";

type Phase = "identity" | "claiming" | "pick" | "empty" | "need-code";

export function VerificationFlowRunner({
  token,
  prepopulatedIdentity = "",
  lti = false,
  ltiTheme = null,
  returnUrl = null,
  returnLabel = null,
  audience = "lti",
}: {
  token: string;
  prepopulatedIdentity?: string;
  lti?: boolean;
  ltiTheme?: LtiColorScheme | null;
  returnUrl?: string | null;
  returnLabel?: string | null;
  audience?: ProductAudience | null;
}) {
  const copy = termsFor(parseProductAudience(audience));
  const shellAudience = parseProductAudience(audience);
  const [phase, setPhase] = useState<Phase>(prepopulatedIdentity ? "claiming" : "identity");
  const [identity, setIdentity] = useState("");
  const [claimedIdentity, setClaimedIdentity] = useState("");
  const [claimedDisplayName, setClaimedDisplayName] = useState<string | null>(null);
  const [claimedStudyCode, setClaimedStudyCode] = useState("");
  const [claimedSessionId, setClaimedSessionId] = useState<string | null>(null);
  const [claimedPrivateToken, setClaimedPrivateToken] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [flowName, setFlowName] = useState("");
  const [presetTopics, setPresetTopics] = useState<TapStartingTopic[]>([]);
  const [exactProblemOnCanvas, setExactProblemOnCanvas] = useState(false);
  const [openingCanvasScene, setOpeningCanvasScene] = useState<IleWorkCanvasScene | null>(null);
  const [commandsConfig, setCommandsConfig] = useState<ProblemCommandsConfig | null>(null);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [enforcedChannels, setEnforcedChannels] = useState<FlowEnforcedChannels>(
    DEFAULT_FLOW_ENFORCED_CHANNELS,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  async function claimIdentity(nextIdentity: string, displayName?: string | null) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/verification-flow/public/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity: nextIdentity, study_code: nextIdentity }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message || "Could not start");
        return;
      }
      const identity = String(payload.identity || nextIdentity.trim());
      setClaimedIdentity(identity);
      setClaimedDisplayName(
        learnerCanvasDisplayName({
          displayName,
          identity,
        }),
      );
      setClaimedStudyCode(String(payload.studyCode || payload.identity || nextIdentity.trim()));
      setClaimedSessionId(
        typeof payload.sessionId === "string" && payload.sessionId.trim()
          ? payload.sessionId.trim()
          : null,
      );
      setClaimedPrivateToken(
        typeof payload.privateToken === "string" && payload.privateToken.trim()
          ? payload.privateToken.trim()
          : null,
      );
      const rawTopics = Array.isArray(payload.topics) ? payload.topics : [];
      const fallback = payload.question ? [payload.question] : [];
      const cards = (rawTopics.length ? rawTopics : fallback)
        .map((item: { id?: unknown; title?: unknown; openingQuestion?: unknown }) => {
          const opening = verificationQuestionStartingPrompt({
            text: String(item?.openingQuestion || item?.title || ""),
          });
          if (!opening) return null;
          return {
            id: String(item?.id || opening),
            title: String(item?.title || opening),
            subtitle: "Starting prompt",
            openingQuestion: opening,
          } satisfies TapStartingTopic;
        })
        .filter((card: TapStartingTopic | null): card is TapStartingTopic => Boolean(card));
      if (payload.emptyPool || cards.length === 0) {
        setPhase("empty");
        return;
      }
      setPresetTopics(cards);
      setTopic(String(payload.topic || ""));
      setFlowName(String(payload.name || ""));
      setExactProblemOnCanvas(payload.exactProblemOnCanvas === true);
      setOpeningCanvasScene(parseFlowOpeningCanvasScene(payload.openingCanvasScene));
      setCommandsConfig(parseProblemCommandsConfig(payload.commands, { strict: false }));
      setDurationMinutes(flowCountdownMinutes(payload.durationMinutes));
      setEnforcedChannels(parseFlowEnforcedChannels(payload.enforcedChannels));
      setLogoUrl(
        typeof payload.logoUrl === "string" && payload.logoUrl.trim()
          ? payload.logoUrl.trim()
          : typeof payload.logo_url === "string" && payload.logo_url.trim()
            ? payload.logo_url.trim()
            : null,
      );
      setPhase("pick");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const fromUrl =
      prepopulatedIdentity ||
      (typeof window === "undefined"
        ? ""
        : parseProtocolLaunchIdentity(new URLSearchParams(window.location.search)));
    if (fromUrl) {
      setIdentity(fromUrl);
      setPhase("claiming");
      void claimIdentity(fromUrl);
      return;
    }
    void ltiLearnerForPublicToken(token).then((learner) => {
      if (learner) {
        void claimIdentity(learner.identity, learner.displayName);
        return;
      }
      void fetch(`/api/verification-flow/public/${encodeURIComponent(token)}`)
        .then((response) => response.json().catch(() => ({})))
        .then((payload: { requireStudyCode?: unknown }) => {
          if (payload.requireStudyCode === true) setPhase("need-code");
        })
        .catch(() => {});
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-claim once on prefilled identity
  }, [token, prepopulatedIdentity]);

  async function claim(event: React.FormEvent) {
    event.preventDefault();
    await claimIdentity(identity);
  }

  async function storeProof(input: {
    prompt: string;
    practice: boolean;
    questionId: string | null;
    policy?: { model: unknown; sequence: unknown } | null;
  }) {
    const response = await fetch(
      `/api/verification-flow/public/${encodeURIComponent(token)}/results`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Keepalive is only for flush-on-unload. End session awaits this
        // response, and keepalive can reject with "Failed to fetch" (64 KiB quota).
        body: JSON.stringify({
          identity: claimedIdentity,
          study_code: claimedStudyCode || claimedIdentity,
          runId: claimedSessionId || undefined,
          source: "runner",
          prompt: input.prompt,
          questionId: input.practice ? null : input.questionId || null,
          policy: input.policy ?? null,
        }),
      },
    );
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.error?.message || "Could not store proof of work");
    }
  }

  if (phase === "pick" && presetTopics.length > 0) {
    return (
      <div
        className="h-screen min-h-0"
        data-verification-public-entry
        data-verification-tap-session
        {...(lti ? { "data-lti-start": "" } : {})}
      >
        <LtiThemeShell
          theme={ltiTheme}
          audience={shellAudience}
          returnUrl={returnUrl}
          returnLabel={returnLabel}
        >
          <OrgLogoProvider logoUrl={logoUrl}>
            <TapScoreClient
              presetStartingTopics={presetTopics}
              localOpening
              sessionId={claimedSessionId || undefined}
              privateToken={claimedPrivateToken || undefined}
              sidebarMode="verification-tap"
              verificationToken={token}
              exactProblemOnCanvas={exactProblemOnCanvas}
              openingCanvasScene={openingCanvasScene}
              commandsConfig={commandsConfig}
              restrictBuiltinCatalog={lti}
              flowName={flowName}
              canvasProblem={topic}
              enforcedChannels={enforcedChannels}
              initialMinutes={durationMinutes}
              lockDuration
              onLocalProof={storeProof}
              learnerActorId={claimedIdentity || null}
              learnerDisplayName={claimedDisplayName}
              initialSession={{
                id: claimedSessionId || undefined,
                workspaceTitle: topic || "Verification flow",
                post_session: returnUrl ? "redirect_url" : "show_results",
                redirect_url: returnUrl || undefined,
              }}
              showEndSession
            />
          </OrgLogoProvider>
        </LtiThemeShell>
      </div>
    );
  }

  if (phase === "empty") {
    const empty = (
      <main className="min-h-screen bg-[var(--lti-bg)] text-[var(--lti-fg)]" data-verification-public-entry>
        <section className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6" data-verification-empty-pool>
          <h1 className="font-serif text-2xl">No starting question</h1>
          <p className="mt-2 text-sm text-[var(--lti-muted)]">
            This verification flow has an empty question pool, so it does not offer generated topics.
          </p>
          <LaunchReturnButton
            mode="leave"
            className="lti-btn-secondary mt-4 px-3 py-2 text-sm font-medium"
          />
        </section>
      </main>
    );
    return (
      <LtiThemeShell
        theme={ltiTheme}
        audience={shellAudience}
        returnUrl={returnUrl}
        returnLabel={returnLabel}
      >
        {empty}
      </LtiThemeShell>
    );
  }

  if (phase === "need-code") {
    const missing = (
      <main className="min-h-screen bg-[var(--lti-bg)] text-[var(--lti-fg)]" data-verification-public-entry>
        <section className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6" data-verification-need-study-code>
          <h1 className="font-serif text-2xl">{copy.canvasNeedCodeTitle}</h1>
          <p className="text-sm text-[var(--lti-muted)]">
            {copy.canvasNeedCodeBody}
          </p>
          <LaunchReturnButton
            mode="leave"
            className="lti-btn-secondary px-3 py-2 text-sm font-medium"
          />
        </section>
      </main>
    );
    return (
      <LtiThemeShell
        theme={ltiTheme}
        audience={shellAudience}
        returnUrl={returnUrl}
        returnLabel={returnLabel}
      >
        {missing}
      </LtiThemeShell>
    );
  }

  if (prepopulatedIdentity || phase === "claiming") {
    const starting = (
      <main
        className="min-h-screen bg-[var(--lti-bg)] text-[var(--lti-fg)]"
        data-verification-public-entry=""
        data-verification-identity-prepopulated=""
      >
        <section className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
            {PROTOCOL_LABEL}
          </p>
          <h1 className="font-serif text-2xl">Starting</h1>
          {error ? (
            <p className="text-sm text-[var(--lti-danger)]">{error}</p>
          ) : (
            <p className="text-sm text-[var(--lti-muted)]">
              Opening this protocol as {prepopulatedIdentity || identity}.
            </p>
          )}
        </section>
      </main>
    );
    return (
      <LtiThemeShell
        theme={ltiTheme}
        audience={shellAudience}
        returnUrl={returnUrl}
        returnLabel={returnLabel}
      >
        {starting}
      </LtiThemeShell>
    );
  }

  const identityForm = (
    <ProductFlowIdentityForm
      identity={identity}
      onIdentityChange={setIdentity}
      error={error}
      busy={busy}
      onSubmit={(event) => void claim(event)}
      lti={lti}
    />
  );
  return (
    <LtiThemeShell
      theme={ltiTheme}
      audience={shellAudience}
      returnUrl={returnUrl}
      returnLabel={returnLabel}
    >
      {identityForm}
    </LtiThemeShell>
  );
}
