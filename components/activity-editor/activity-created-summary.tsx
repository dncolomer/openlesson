"use client";

import { useState } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import {
  AE_BTN,
  AE_BTN_SECONDARY,
  AE_CARD,
  AE_HINT,
  AE_LABEL,
} from "@/components/activity-editor/authoring-chrome";
import { CopyLinkRow } from "@/components/activity-editor/copy-link-row";
import { HostedAppearanceToggle, useHostedAppearance } from "@/components/hosted-appearance-shell";
import { LaunchReturnButton } from "@/components/launch/launch-return-button";
import { activityEditorPath } from "@/lib/activity-editor/paths";
import {
  activityAbsoluteUrl,
  activityEmbedSnippet,
  activityManagePath,
  activityParticipantPath,
  summarizeProblem,
  type ActivityPublishedSummary,
} from "@/lib/activity-editor/published";
import { activityEditorLanguageLabel } from "@/lib/activity-editor/summary";
import type { ProductAudience } from "@/lib/audience/terminology";

export function ActivityCreatedSummary({
  summary,
  origin,
  audience,
  draftToken,
}: {
  summary: ActivityPublishedSummary;
  origin: string;
  audience: ProductAudience;
  draftToken?: string;
}) {
  const terms = useTerms();
  const { appearance } = useHostedAppearance();
  const [creatingAnother, setCreatingAnother] = useState(false);
  const [createError, setCreateError] = useState("");
  const participantPath = activityParticipantPath(summary.publicToken);
  const managePath = activityManagePath(summary.publicToken, audience);
  const participantUrl = activityAbsoluteUrl(origin, participantPath);
  const manageUrl = activityAbsoluteUrl(origin, managePath);
  const embed = activityEmbedSnippet(participantUrl, summary.name || "Uncertain Systems activity");
  const problem = summarizeProblem(summary.problem);
  const duration = summary.durationMinutes ? `${summary.durationMinutes} min` : "Default length";
  const reference = summary.referenceReady ? "Recorded" : "Generated after you add it";
  const tools = summary.tools.length ? summary.tools.join(", ") : "Canvas only";
  const language = activityEditorLanguageLabel(summary.conversationLanguage);

  async function createAnother() {
    setCreatingAnother(true);
    setCreateError("");
    try {
      const response = await fetch("/api/editor", { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error?.message || "Could not open a new draft");
      const nextToken = String(payload.token || "").trim();
      const nextUrl =
        String(payload.url || "").trim() || (nextToken ? activityEditorPath(nextToken) : "");
      if (!nextUrl) throw new Error("Could not open a new draft");
      window.location.assign(nextUrl);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Could not open a new draft");
      setCreatingAnother(false);
    }
  }

  return (
    <main
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-region-theme={appearance}
      data-activity-created=""
      data-activity-editor-thank-you=""
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:gap-10 lg:px-8 lg:py-20">
        <header className="flex items-start justify-between gap-4 sm:gap-6">
          <div className="min-w-0 max-w-3xl">
            <p className={AE_LABEL}>Uncertain Systems</p>
            <h1 className="mt-2 font-serif text-4xl text-[var(--kr-ink)] sm:text-5xl">
              {terms.activityReadyTitle}
            </h1>
            <p className="mt-3 text-base text-[var(--kr-ink-secondary)]">{terms.activityReadyBody}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <LaunchReturnButton
              mode="leave"
              className={`${AE_BTN_SECONDARY} h-9 px-3 text-xs`}
            />
            <HostedAppearanceToggle className="hosted-appearance-toggle shrink-0" inline />
          </div>
        </header>

        <section className={AE_CARD} data-activity-created-card="" data-activity-created-confirmation="">
          <p className={AE_LABEL}>Activity</p>
          <h2 className="mt-2 font-serif text-xl text-[var(--kr-ink)] sm:text-2xl">
            {summary.name || "Untitled activity"}
          </h2>
          {problem ? <p className={AE_HINT}>{problem}</p> : null}
          <p className={`${AE_LABEL} mt-6`}>Activity details</p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2" data-activity-created-details="">
            <div>
              <dt className={AE_LABEL}>{terms.exerciseTimeLimit}</dt>
              <dd className="mt-1" data-activity-created-duration="">
                {duration}
              </dd>
            </div>
            <div>
              <dt className={AE_LABEL}>Reference</dt>
              <dd className="mt-1" data-activity-created-reference="">
                {reference}
              </dd>
            </div>
            <div>
              <dt className={AE_LABEL}>Language</dt>
              <dd className="mt-1">{language}</dd>
            </div>
            <div>
              <dt className={AE_LABEL}>{terms.userTools}</dt>
              <dd className="mt-1" data-activity-created-tools="">
                {tools}
              </dd>
            </div>
          </dl>
        </section>

        <section className={`${AE_CARD} space-y-8`} data-activity-created-links="">
          <CopyLinkRow
            testId="participant"
            label={terms.participantLinkLabel}
            hint={terms.participantLinkHint}
            value={participantUrl}
            openHref={participantPath}
          />
          <CopyLinkRow
            testId="embed"
            label={terms.embedLabel}
            hint={terms.embedHint}
            value={embed}
            multiline
          />
          <CopyLinkRow
            testId="manage"
            label={audience === "signed" ? "Group results" : terms.manageLinkLabel}
            hint={terms.manageLinkHint}
            value={manageUrl}
            openHref={managePath}
          />
        </section>

        {createError ? <p className="text-sm text-[var(--kr-warn)]">{createError}</p> : null}

        <div className="flex flex-wrap gap-3">
          {draftToken || summary.activityId ? (
            <button
              type="button"
              className={AE_BTN}
              data-activity-created-edit=""
              disabled={creatingAnother}
              onClick={() => {
                if (draftToken) {
                  window.location.assign(activityEditorPath(draftToken));
                  return;
                }
                void (async () => {
                  setCreatingAnother(true);
                  setCreateError("");
                  try {
                    const response = await fetch("/api/editor", {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify({ activity_id: summary.activityId }),
                    });
                    const payload = await response.json().catch(() => ({}));
                    if (!response.ok) {
                      throw new Error(payload?.error?.message || "Could not open the editor");
                    }
                    const nextUrl = String(payload.url || "").trim();
                    if (!nextUrl) throw new Error("Could not open the editor");
                    window.location.assign(nextUrl);
                  } catch (err) {
                    setCreateError(err instanceof Error ? err.message : "Could not open the editor");
                    setCreatingAnother(false);
                  }
                })();
              }}
            >
              {creatingAnother ? "Opening…" : terms.editActivity}
            </button>
          ) : null}
          <button
            type="button"
            className={AE_BTN_SECONDARY}
            data-activity-created-another=""
            disabled={creatingAnother}
            onClick={() => void createAnother()}
          >
            {creatingAnother ? "Opening…" : "Create another"}
          </button>
        </div>
      </div>
    </main>
  );
}
