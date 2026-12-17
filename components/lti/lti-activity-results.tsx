"use client";

import { useId, useMemo } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import { HostedAppearanceToggle, useHostedAppearance } from "@/components/hosted-appearance-shell";
import { ThreeReadingsView } from "@/components/readings/three-readings-view";
import type { LtiActivityResultsModel } from "@/lib/lti/activity-results";
import { RESULTS_DEMO_TOKEN } from "@/lib/demo/hosted-results-demo";
import { overlayDemoJourneyReadings } from "@/lib/demo/lms-journey";
import { PersonRunsView } from "@/components/readings/person-runs-view";
import { formatStoredDistance, presentThreeReadingsFromLti } from "@/lib/readings/three-readings";
import type { LtiActivityPersonResultsModel } from "@/lib/lti/activity-results";

const LABEL = "font-mono text-[10px] uppercase tracking-[2px] text-[var(--lti-subtle)]";
const CARD = "console-copy rounded-none p-5 sm:p-6";

function formatWhen(value: string | null): string {
  if (!value) return "Not yet";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return "Not yet";
  return new Date(ms).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

export function LtiActivityResultsForbidden() {
  const terms = useTerms();
  return (
    <main className="min-h-screen px-6 py-10" data-lti-activity-results-forbidden="">
      <div className="mx-auto max-w-2xl">
        <p className={LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">{terms.resultsForbiddenTitle}</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">{terms.resultsForbiddenBody}</p>
      </div>
    </main>
  );
}

export function LtiActivityResultsMissing({ message }: { message: string }) {
  return (
    <main className="min-h-screen px-6 py-10" data-lti-activity-results-missing="">
      <div className="mx-auto max-w-2xl">
        <p className={LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">Activity not found</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">{message}</p>
      </div>
    </main>
  );
}

export function LtiActivityResultsView({
  model,
}: {
  model: LtiActivityResultsModel;
  initialTab?: string;
}) {
  const terms = useTerms();
  const titleId = useId();
  const { appearance: theme } = useHostedAppearance();
  const readings = useMemo(() => {
    const live = overlayDemoJourneyReadings(model.publicToken, presentThreeReadingsFromLti(model));
    if (model.publicToken !== RESULTS_DEMO_TOKEN) return live;
    return {
      ...live,
      simulated: true,
      subtitle: live.subtitle || "Demo data. Labelled simulated class.",
    };
  }, [model]);

  return (
    <main
      className="min-h-screen"
      data-lti-activity-results=""
      data-lti-teacher-results=""
      data-public-knowledge-region-shell=""
      data-region-theme={theme}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 py-6 sm:px-6">
        <header className="flex flex-col gap-3 border-b border-[var(--kr-border)] pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
              Uncertain Systems
            </p>
            <h1 className="mt-2 font-serif text-2xl text-[var(--kr-ink)]">Three readings</h1>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{model.protocolName}</p>
            <HostedAppearanceToggle
              className="hosted-appearance-toggle mt-3"
              inline
            />
          </div>
          {model.previewHref ? (
            <div className="flex flex-wrap items-center gap-2">
              <a
                className="lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium"
                href={model.previewHref}
              >
                {terms.previewAsUser}
              </a>
            </div>
          ) : null}
        </header>

        <div className="mt-5 min-h-0 flex-1">
          <ThreeReadingsView model={readings} />
        </div>

        <section className={`${CARD} mt-6`} data-hosted-results-people="">
          <p className={LABEL}>People</p>
          <h2 className="mt-2 text-lg">Everyone on this activity</h2>
          {model.learners.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--lti-muted)]">Not yet</p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--kr-border)]">
              {model.learners.map((learner) => {
                const href =
                  model.resultsBasePath && learner.lmsUserId
                    ? `${model.resultsBasePath}/people/${encodeURIComponent(learner.lmsUserId)}`
                    : "";
                return (
                  <li key={learner.identity} className="py-3 first:pt-0">
                    {href ? (
                      <a
                        className="text-sm text-[var(--kr-ink)] underline-offset-2 hover:underline"
                        href={href}
                        data-hosted-results-open-person={learner.lmsUserId}
                      >
                        {learner.displayName}
                      </a>
                    ) : (
                      <span className="text-sm">{learner.displayName}</span>
                    )}
                    <p className="mt-1 text-xs text-[var(--kr-ink-muted)]">
                      {learner.sessionCount === 1 ? "1 session" : `${learner.sessionCount} sessions`}
                      {" · "}
                      Reference {formatStoredDistance(learner.latestDistance)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {(model.commandInvocations?.length ?? 0) > 0 ? (
          <section className={`${CARD} mt-6`} data-lti-command-review="" aria-labelledby={titleId}>
            <p className={LABEL}>Command submissions</p>
            <h2 id={titleId} className="mt-2 text-lg">{terms.commandReviewHeading}</h2>
            <p className="mt-1 text-sm text-[var(--lti-muted)]">
              These values are a private session record. They are not part of the embeddings path.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead>
                  <tr className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
                    <th className="py-2 pr-3">When</th>
                    <th className="py-2 pr-3">{terms.userColumn}</th>
                    <th className="py-2 pr-3">Command</th>
                    <th className="py-2 pr-3">Inputs</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {model.commandInvocations!.map((row) => (
                    <tr key={row.invocation_id} className="border-t border-[var(--lti-subtle)]/30">
                      <td className="py-2 pr-3 align-top">{formatWhen(row.server_time)}</td>
                      <td className="py-2 pr-3 align-top">{row.actor_label}</td>
                      <td className="py-2 pr-3 align-top">{row.command_label}</td>
                      <td className="py-2 pr-3 align-top">
                        {row.inputs
                          .map((field) => `${field.label}: ${JSON.stringify(field.value)}`)
                          .join("; ")}
                      </td>
                      <td className="py-2 align-top">{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

export function LtiActivityPersonResultsView({
  model,
}: {
  model: LtiActivityPersonResultsModel;
}) {
  const terms = useTerms();
  const { appearance: theme } = useHostedAppearance();
  return (
    <main
      className="min-h-screen"
      data-lti-activity-person-results=""
      data-hosted-person-results=""
      data-region-theme={theme}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 py-6 sm:px-6">
        <header className="flex flex-col gap-3 border-b border-[var(--kr-border)] pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
              Uncertain Systems
            </p>
            <h1 className="mt-2 font-serif text-2xl text-[var(--kr-ink)]">{model.displayName}</h1>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{model.protocolName}</p>
            <HostedAppearanceToggle
              className="hosted-appearance-toggle mt-3"
              inline
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              className="lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium"
              href={model.resultsBasePath}
            >
              Group readings
            </a>
            {model.previewHref ? (
              <a
                className="lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium"
                href={model.previewHref}
              >
                {terms.previewAsUser}
              </a>
            ) : null}
          </div>
        </header>
        <div className="mt-5 min-h-0 flex-1">
          <PersonRunsView displayName={model.displayName} runs={model.runs} />
        </div>
      </div>
    </main>
  );
}
