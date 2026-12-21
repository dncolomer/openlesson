"use client";

import { useTerms } from "@/components/audience/audience-provider";
import { CopyLinkRow } from "@/components/activity-editor/copy-link-row";
import { LTI_CARD, LTI_HINT, LTI_LABEL } from "@/components/lti/lti-deep-link-chrome";
import {
  activityAbsoluteUrl,
  activityEmbedSnippet,
  activityManagePath,
  activityParticipantPath,
  summarizeProblem,
  type ActivityPublishedSummary,
} from "@/lib/activity-editor/published";
import type { ProductAudience } from "@/lib/audience/terminology";

export function ActivityCreatedSummary({
  summary,
  origin,
  audience,
}: {
  summary: ActivityPublishedSummary;
  origin: string;
  audience: ProductAudience;
}) {
  const terms = useTerms();
  const participantPath = activityParticipantPath(summary.publicToken);
  const managePath = activityManagePath(summary.publicToken, audience);
  const participantUrl = activityAbsoluteUrl(origin, participantPath);
  const manageUrl = activityAbsoluteUrl(origin, managePath);
  const embed = activityEmbedSnippet(participantUrl, summary.name || "Uncertain Systems activity");
  const problem = summarizeProblem(summary.problem);
  const duration = summary.durationMinutes ? `${summary.durationMinutes} min` : "Default length";
  const reference = summary.referenceReady ? "Recorded" : "Generated after you add it";
  const tools = summary.tools.length ? summary.tools.join(", ") : "Canvas only";

  return (
    <main
      className="min-h-full bg-[var(--lti-bg)] px-4 py-6 sm:px-6 sm:py-10"
      data-activity-created=""
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <div>
          <p className={LTI_LABEL}>Uncertain Systems</p>
          <h1 className="mt-2 font-serif text-2xl">{terms.activityReadyTitle}</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--lti-muted)]">{terms.activityReadyBody}</p>
        </div>

        <section className={LTI_CARD} data-activity-created-card="">
          <p className={LTI_LABEL}>Activity</p>
          <h2 className="mt-2 text-lg">{summary.name || "Untitled activity"}</h2>
          {problem ? <p className={LTI_HINT}>{problem}</p> : null}
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className={LTI_LABEL}>{terms.exerciseTimeLimit}</dt>
              <dd className="mt-1" data-activity-created-duration="">
                {duration}
              </dd>
            </div>
            <div>
              <dt className={LTI_LABEL}>Reference</dt>
              <dd className="mt-1" data-activity-created-reference="">
                {reference}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className={LTI_LABEL}>{terms.userTools}</dt>
              <dd className="mt-1" data-activity-created-tools="">
                {tools}
              </dd>
            </div>
          </dl>
        </section>

        <section className={`${LTI_CARD} space-y-8`} data-activity-created-links="">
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
            label={terms.manageLinkLabel}
            hint={terms.manageLinkHint}
            value={manageUrl}
            openHref={managePath}
          />
        </section>
      </div>
    </main>
  );
}
