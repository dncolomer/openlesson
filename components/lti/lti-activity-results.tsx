"use client";

import { useId, useMemo } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import { HostedAppearanceToggle, useHostedAppearance } from "@/components/hosted-appearance-shell";
import { ThreeReadingsView } from "@/components/readings/three-readings-view";
import type { LtiActivityResultsModel } from "@/lib/lti/activity-results";
import { presentThreeReadingsFromLti } from "@/lib/readings/three-readings";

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
  initialExternalUserId,
}: {
  model: LtiActivityResultsModel;
  initialTab?: string;
  initialExternalUserId?: string;
}) {
  const terms = useTerms();
  const titleId = useId();
  const { appearance: theme } = useHostedAppearance();
  const focusedPerson = String(initialExternalUserId || "").trim();
  const readings = useMemo(
    () => presentThreeReadingsFromLti(model, focusedPerson),
    [focusedPerson, model],
  );

  return (
    <main
      className="min-h-screen"
      data-lti-activity-results=""
      data-lti-focused-person={focusedPerson || undefined}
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
          <div className="flex flex-wrap items-center gap-2">
            <a
              className="lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium"
              href={model.previewHref}
            >
              {terms.previewAsUser}
            </a>
          </div>
        </header>

        <div className="mt-5 min-h-0 flex-1">
          <ThreeReadingsView model={readings} />
        </div>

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
