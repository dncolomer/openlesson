"use client";

import { useState } from "react";
import { HostedAppearanceToggle, useHostedAppearance } from "@/components/hosted-appearance-shell";
import {
  AE_BTN,
  AE_BTN_SECONDARY,
  AE_CARD,
  AE_HINT,
  AE_LABEL,
} from "@/components/activity-editor/authoring-chrome";
import {
  activityEditorLanguageLabel,
  activityEditorTimeLimitLabel,
} from "@/lib/activity-editor/summary";
import { hostedResultsGroupPath } from "@/lib/lti/session";
import type { ProductAudience } from "@/lib/audience/terminology";

export type ActivityCreatedDetails = {
  title: string;
  durationMinutes: string;
  language: string;
  tools: string;
  publicToken: string;
  activityId: string;
  returnUrl: string;
};

function absoluteHref(path: string): string {
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}

function CopyOpenRow({
  label,
  href,
  testId,
}: {
  label: string;
  href: string;
  testId: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-2" data-activity-created-link={testId}>
      <p className={AE_LABEL}>{label}</p>
      <p className="break-all text-sm text-[var(--kr-ink)]">{href}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={AE_BTN_SECONDARY}
          data-activity-created-copy={testId}
          onClick={() => {
            const write = navigator.clipboard?.writeText;
            if (!write) return;
            void write(href).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            });
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
        <a
          className={AE_BTN_SECONDARY}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-activity-created-open={testId}
        >
          Open
        </a>
      </div>
    </div>
  );
}

export function ActivityCreatedPage({
  details,
  audience,
  onCreateAnother,
  creatingAnother,
}: {
  details: ActivityCreatedDetails;
  audience: ProductAudience;
  onCreateAnother: () => void;
  creatingAnother?: boolean;
}) {
  const { appearance } = useHostedAppearance();
  const door = audience === "signed" ? "signed" : "lti";
  const participantPath = `/a/${encodeURIComponent(details.publicToken)}`;
  const groupPath = hostedResultsGroupPath(details.publicToken, door);
  return (
    <main
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-region-theme={appearance}
      data-activity-editor-thank-you=""
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:gap-10 lg:px-8 lg:py-20">
        <header className="flex items-start justify-between gap-4 sm:gap-6">
          <div className="min-w-0 max-w-3xl">
            <p className={AE_LABEL}>Uncertain Systems</p>
            <h1 className="mt-2 font-serif text-4xl text-[var(--kr-ink)] sm:text-5xl">
              Thank you
            </h1>
            <p className="mt-3 text-base text-[var(--kr-ink-secondary)]">
              The activity is created. Share the participant link. Open group results as people
              work.
            </p>
          </div>
          <HostedAppearanceToggle className="hosted-appearance-toggle shrink-0" inline />
        </header>

        <section className={AE_CARD} data-activity-created-confirmation="">
          <p className={AE_LABEL}>Created</p>
          <h2 className="mt-2 font-serif text-xl text-[var(--kr-ink)] sm:text-2xl">
            {details.title || "Activity"}
          </h2>
          <p className={`${AE_HINT} mt-2`}>
            Uncertain Systems is getting the problem ready. People work on the canvas from the
            participant link.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          <section className={AE_CARD}>
            <CopyOpenRow
              label="Participant link"
              href={absoluteHref(participantPath)}
              testId="participant"
            />
          </section>
          <section className={AE_CARD}>
            <CopyOpenRow
              label="Group results"
              href={absoluteHref(groupPath)}
              testId="group"
            />
          </section>
        </div>

        <section className={AE_CARD} data-activity-created-details="">
          <p className={AE_LABEL}>Activity details</p>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className={AE_LABEL}>Title</dt>
              <dd className="mt-1 text-sm">{details.title || "Untitled"}</dd>
            </div>
            <div>
              <dt className={AE_LABEL}>Time limit</dt>
              <dd className="mt-1 text-sm">{activityEditorTimeLimitLabel(details.durationMinutes)}</dd>
            </div>
            <div>
              <dt className={AE_LABEL}>Language</dt>
              <dd className="mt-1 text-sm">{activityEditorLanguageLabel(details.language)}</dd>
            </div>
            <div>
              <dt className={AE_LABEL}>Tools</dt>
              <dd className="mt-1 text-sm">{details.tools}</dd>
            </div>
          </dl>
        </section>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={AE_BTN}
            data-activity-created-another=""
            disabled={creatingAnother}
            onClick={onCreateAnother}
          >
            {creatingAnother ? "Opening…" : "Create another"}
          </button>
          {details.returnUrl ? (
            <a className={AE_BTN_SECONDARY} href={details.returnUrl} data-activity-created-return="">
              Continue
            </a>
          ) : null}
        </div>
      </div>
    </main>
  );
}
