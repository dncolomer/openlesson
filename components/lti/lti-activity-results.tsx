"use client";

import { useId, useMemo, useState } from "react";
import { useAudience, useTerms } from "@/components/audience/audience-provider";
import { DemoAiUse } from "@/components/demo/demo-ai-use";
import { DemoApproaches } from "@/components/demo/demo-approaches";
import { DemoLearnerPaths } from "@/components/demo/demo-learner-paths";
import { DemoOverview } from "@/components/demo/demo-overview";
import { LtiLearnerDrilldown } from "@/components/lti/lti-learner-drilldown";
import { KnowledgeRegionClassDrift } from "@/components/product-flow/knowledge-region-class-drift";
import { KnowledgeRegionPage } from "@/components/product-flow/knowledge-region-page";
import type { DemoTabId } from "@/lib/demo/region-analytics";
import { presentDemoOverviewSummary } from "@/lib/demo/region-analytics";
import type { RegionDemoTheme } from "@/lib/demo/region-theme";
import { teacherTabLabel } from "@/lib/audience/terminology";
import {
  ltiCohortLowDataCopy,
  LTI_TEACHER_TABS,
  initialTeacherTab,
  parseLtiTeacherTab,
  type LtiTeacherTabId,
} from "@/lib/lti/activity-cohort";
import { placeLtiClusterWheel } from "@/lib/lti/activity-results-layout";
import type { LtiActivityResultsModel } from "@/lib/lti/activity-results";
import { formatStudioHighDimDistance } from "@/lib/regions/knowledge-region-view";

const LABEL = "font-mono text-[10px] uppercase tracking-[2px] text-[var(--lti-subtle)]";
const CARD = "console-copy rounded-none p-5 sm:p-6";

function formatWhen(value: string | null): string {
  if (!value) return "Not yet";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return "Not yet";
  return new Date(ms).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

function formatDistance(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "Not yet";
  return formatStudioHighDimDistance(value);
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

function LtiLearnersPanel({
  model,
  onOpenLearner,
}: {
  model: LtiActivityResultsModel;
  onOpenLearner: (identity: string) => void;
}) {
  const terms = useTerms();
  const layout = placeLtiClusterWheel({ clusters: model.clusters, learners: model.learners });
  const titleId = useId();
  const descId = useId();
  const [tip, setTip] = useState<string | null>(null);
  const maxBar = Math.max(1, ...model.histogram.map((bin) => bin.count));
  const hasClusters = model.clusters.length > 0;
  const letterByIdentity = new Map(layout.marks.map((mark) => [mark.identity, mark.letter]));

  return (
    <div className="flex flex-col gap-6" data-lti-learners-panel="">
        <section className={CARD} aria-labelledby={`${titleId}-table`}>
          <p className={LABEL}>{terms.learnersEyebrow}</p>
          <h2 id={`${titleId}-table`} className="mt-2 text-lg">
            Latest distance to the Uncertain Systems reference
          </h2>
          {model.learners.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--lti-muted)]">{terms.noUsersYet}</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--lti-border)] text-[var(--lti-subtle)]">
                    <th className="py-2 pr-3 font-medium">Mark</th>
                    <th className="py-2 pr-3 font-medium">{terms.userColumn}</th>
                    <th className="py-2 pr-3 font-medium">Sessions</th>
                    <th className="py-2 pr-3 font-medium">Latest distance</th>
                    <th className="py-2 pr-3 font-medium">Average distance</th>
                    <th className="py-2 pr-3 font-medium">Nearest simulated cluster</th>
                    <th className="py-2 font-medium">Last activity</th>
                  </tr>
                </thead>
                <tbody>
                  {model.learners.map((row) => (
                    <tr key={row.identity} className="border-b border-[var(--lti-border)]">
                      <td className="py-2 pr-3">{letterByIdentity.get(row.identity) || "Not yet"}</td>
                      <td className="py-2 pr-3">
                        <button
                          type="button"
                          className="text-left underline-offset-2 hover:underline"
                          data-lti-open-learner={row.identity}
                          onClick={() => onOpenLearner(row.identity)}
                        >
                          <div>{row.displayName}</div>
                          {row.displayName !== row.lmsUserId ? (
                            <div className="text-xs text-[var(--lti-subtle)]">
                              {terms.userIdLabel} {row.lmsUserId}
                            </div>
                          ) : null}
                        </button>
                      </td>
                      <td className="py-2 pr-3">{row.sessionCount}</td>
                      <td className="py-2 pr-3">{formatDistance(row.latestDistance)}</td>
                      <td className="py-2 pr-3">{formatDistance(row.averageDistance)}</td>
                      <td className="py-2 pr-3">{row.nearestClusterName || "Not yet"}</td>
                      <td className="py-2">{formatWhen(row.lastActivityAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <section className={CARD} aria-labelledby={`${titleId}-wheel`}>
            <p className={LABEL}>Cluster wheel</p>
            <h2 id={`${titleId}-wheel`} className="mt-2 text-lg">
              Simulated exploration clusters
            </h2>
            <p id={descId} className="mt-1 text-sm text-[var(--lti-muted)]">
              Center is closer to the Uncertain Systems reference uncertainty model. Each sector is one
              simulated cluster. Marks use letters from the table, not colour alone.
            </p>
            {!hasClusters ? (
              <p className="mt-4 text-sm text-[var(--lti-muted)]" data-lti-cluster-wheel-empty="">
                Simulated clusters are not available for this protocol yet, so there is nothing to plot
                on the wheel. {terms.wheelShowsUsers}
              </p>
            ) : (
              <>
                <svg
                  className="mt-4 w-full max-w-md"
                  viewBox="0 0 360 360"
                  role="img"
                  aria-labelledby={`${titleId}-wheel`}
                  aria-describedby={descId}
                >
                  <title>Cluster wheel for this protocol</title>
                  {layout.sections.map((section) => (
                    <g key={section.clusterId}>
                      <path
                        d={section.path}
                        fill="none"
                        stroke="currentColor"
                        strokeOpacity={0.45}
                      />
                      <text
                        x={layout.cx + Math.cos(section.midAngle) * (layout.radius + 18)}
                        y={layout.cy + Math.sin(section.midAngle) * (layout.radius + 18)}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="10"
                        fill="currentColor"
                      >
                        {section.index + 1}. {section.label}
                      </text>
                    </g>
                  ))}
                  <circle
                    cx={layout.cx}
                    cy={layout.cy}
                    r={layout.inner}
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray="2 3"
                    strokeOpacity={0.5}
                  />
                  {layout.marks.map((mark) => (
                    <g
                      key={mark.identity}
                      onMouseEnter={() =>
                        setTip(
                          `${mark.label}: distance ${formatDistance(mark.distance)}, cluster ${mark.clusterName || "Not yet"}`,
                        )
                      }
                      onMouseLeave={() => setTip(null)}
                      onFocus={() =>
                        setTip(
                          `${mark.label}: distance ${formatDistance(mark.distance)}, cluster ${mark.clusterName || "Not yet"}`,
                        )
                      }
                      onBlur={() => setTip(null)}
                    >
                      <circle
                        cx={mark.x}
                        cy={mark.y}
                        r={9}
                        fill="var(--lti-btn-bg)"
                        stroke="currentColor"
                        tabIndex={0}
                      >
                        <title>{`${mark.label}: distance ${formatDistance(mark.distance)}; nearest cluster ${mark.clusterName || "none"}`}</title>
                      </circle>
                      <text
                        x={mark.x}
                        y={mark.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="10"
                        fill="var(--lti-btn-fg)"
                      >
                        {mark.letter}
                      </text>
                    </g>
                  ))}
                </svg>
                <p className="mt-2 min-h-5 text-sm text-[var(--lti-muted)]" aria-live="polite">
                  {tip}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {layout.sections.map((section) => (
                    <li key={section.clusterId}>
                      <span className="font-medium">
                        {section.index + 1}. {section.label}
                      </span>
                      <span className="text-[var(--lti-muted)]">
                        {" "}
                        · {section.sampleCount} simulated samples
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className={CARD} aria-labelledby={`${titleId}-hist`}>
            <p className={LABEL}>Distribution</p>
            <h2 id={`${titleId}-hist`} className="mt-2 text-lg">
              Distances to the reference
            </h2>
            {model.histogram.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--lti-muted)]">No distances yet for this activity.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {model.histogram.map((bin) => (
                  <li key={bin.label}>
                    <div className="flex justify-between text-xs text-[var(--lti-subtle)]">
                      <span>{bin.label}</span>
                      <span>{bin.count}</span>
                    </div>
                    <div className="mt-1 h-2 bg-[var(--lti-input-bg)]" aria-hidden="true">
                      <div
                        className="h-2 bg-[var(--lti-fg)]"
                        style={{ width: `${(bin.count / maxBar) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
    </div>
  );
}

export function LtiActivityResultsView({
  model,
  initialTab,
  initialExternalUserId,
}: {
  model: LtiActivityResultsModel;
  initialTab?: LtiTeacherTabId;
  initialExternalUserId?: string;
}) {
  const terms = useTerms();
  const audience = useAudience();
  const details = model.cohort.details;
  const tabs = LTI_TEACHER_TABS.filter((tab) => {
    if (tab.id === "ai_use" && !details?.aiUseClusters?.length) return false;
    return true;
  });
  const focusedPerson = String(initialExternalUserId || "").trim();
  const [tab, setTab] = useState<LtiTeacherTabId>(() =>
    initialTeacherTab({
      initialTab,
      externalUserId: focusedPerson,
      allowed: tabs.map((row) => row.id),
    }),
  );
  const [theme, setTheme] = useState<RegionDemoTheme>("dark");
  const [selectedIdentity, setSelectedIdentity] = useState(() => {
    const wanted = String(initialExternalUserId || "").trim();
    if (!wanted) return model.learners[0]?.identity ?? "";
    const match = model.learners.find(
      (row) => row.identity === wanted || row.lmsUserId === wanted || row.identity.endsWith(`:${wanted}`),
    );
    return match?.identity ?? wanted;
  });
  const [aiUseThreshold, setAiUseThreshold] = useState(0.35);
  const summary = useMemo(
    () => (details ? presentDemoOverviewSummary(details, aiUseThreshold) : null),
    [aiUseThreshold, details],
  );
  const selectedLearner = model.learners.find((row) => row.identity === selectedIdentity) ?? null;
  const pathKey = selectedLearner?.displayName || selectedIdentity;
  const lowCopy =
    model.cohort.dataState === "empty"
      ? terms.overviewEmpty
      : model.cohort.dataState === "low"
        ? terms.overviewLow
        : ltiCohortLowDataCopy(model.cohort.dataState);

  function openLearner(identity: string) {
    setSelectedIdentity(identity);
    setTab("paths");
  }

  function goTab(next: LtiTeacherTabId | DemoTabId) {
    const mapped = parseLtiTeacherTab(next, tabs.map((row) => row.id));
    setTab(mapped);
  }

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
            <h1 className="mt-2 font-serif text-2xl text-[var(--kr-ink)]">{terms.overviewTitle}</h1>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{model.protocolName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="kr-seg-track inline-flex items-center p-0.5" role="group" aria-label="Appearance mode">
              <button
                type="button"
                aria-pressed={theme === "light"}
                className="kr-seg-btn px-2.5 py-1.5 text-xs"
                onClick={() => setTheme("light")}
              >
                Light
              </button>
              <button
                type="button"
                aria-pressed={theme === "dark"}
                className="kr-seg-btn px-2.5 py-1.5 text-xs"
                onClick={() => setTheme("dark")}
              >
                Black
              </button>
            </div>
            <a
              className="lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium"
              href={model.previewHref}
            >
              {terms.previewAsUser}
            </a>
          </div>
        </header>

        <nav
          className="-mb-px mt-2 flex items-center gap-1 overflow-x-auto sm:gap-5"
          role="tablist"
          aria-label={terms.overviewNavLabel}
          data-lti-teacher-tabs=""
        >
          {tabs.map((row) => {
            const selected = tab === row.id;
            return (
              <button
                key={row.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className="kr-nav-tab shrink-0 px-2 py-2.5 text-[13px] font-medium max-md:min-h-11 sm:px-0.5"
                data-lti-teacher-tab={row.id}
                onClick={() => setTab(row.id)}
              >
                {teacherTabLabel(audience, row.id)}
              </button>
            );
          })}
        </nav>

        {model.cohort.classDriftSource === "demo-illustration" ? (
          <p className="mt-3 text-xs text-[var(--kr-ink-secondary)]" data-lti-class-drift-illustration="">
            {terms.driftIllustration}
          </p>
        ) : null}

        <div className="mt-5 min-h-0 flex-1">
          {tab === "overview" ? (
            summary ? (
              <DemoOverview summary={summary} theme={theme} onNavigate={goTab} />
            ) : (
              <p className="text-sm text-[var(--kr-ink-secondary)]" data-lti-cohort-empty="">
                {lowCopy}
              </p>
            )
          ) : null}

          {tab === "learners" ? (
            <LtiLearnersPanel model={model} onOpenLearner={openLearner} />
          ) : null}

          {tab === "drift" ? (
            model.cohort.classDrift ? (
              <div className="kr-card overflow-hidden">
                <KnowledgeRegionClassDrift series={model.cohort.classDrift} theme={theme} />
              </div>
            ) : (
              <p className="text-sm text-[var(--kr-ink-secondary)]" data-lti-class-drift-empty="">
                {lowCopy}
              </p>
            )
          ) : null}

          {tab === "approaches" ? (
            summary ? (
              <DemoApproaches
                approaches={summary.approaches}
                driftView={summary.driftView}
                onSelectLearner={(identity) => {
                  const match = model.learners.find(
                    (row) => row.displayName === identity || row.identity === identity,
                  );
                  openLearner(match?.identity || identity);
                }}
                onOpenMap={() => setTab("map")}
              />
            ) : (
              <p className="text-sm text-[var(--kr-ink-secondary)]">{lowCopy}</p>
            )
          ) : null}

          {tab === "ai_use" && summary ? (
            <DemoAiUse
              summary={summary.aiUse}
              theme={theme}
              onThresholdChange={setAiUseThreshold}
              onSelectLearner={(identity) => {
                const match = model.learners.find(
                  (row) => row.displayName === identity || row.identity === identity,
                );
                openLearner(match?.identity || identity);
              }}
              onOpenPolarMap={() => setTab("map")}
            />
          ) : null}

          {tab === "paths" ? (
            <div>
              {summary ? (
                <DemoLearnerPaths
                  paths={summary.learnerPaths}
                  selectedIdentityKey={pathKey}
                  theme={theme}
                  onSelectIdentity={(key) => {
                    const match = model.learners.find(
                      (row) => row.displayName === key || row.identity === key,
                    );
                    setSelectedIdentity(match?.identity || key);
                  }}
                  onOpenOnMap={() => setTab("map")}
                />
              ) : (
                <p className="text-sm text-[var(--kr-ink-secondary)]">{lowCopy}</p>
              )}
              {selectedLearner || focusedPerson ? (
                <LtiLearnerDrilldown
                  displayName={selectedLearner?.displayName || focusedPerson}
                  sessions={model.learnerSessions[selectedLearner?.identity || selectedIdentity] ?? []}
                  timeline={model.learnerTimelines[selectedLearner?.identity || selectedIdentity] ?? []}
                  deliveryNote={selectedLearner?.deliveryNote ?? null}
                />
              ) : null}
            </div>
          ) : null}

          {tab === "map" ? (
            details ? (
              <KnowledgeRegionPage
                key={pathKey}
                regionId={details.id}
                chrome="figure"
                initialDetails={details}
                initialTheme={theme}
                initialView="map"
                initialIdentity={pathKey || null}
              />
            ) : (
              <p className="text-sm text-[var(--kr-ink-secondary)]" data-lti-region-map-empty="">
                A region map appears after simulated clusters exist for this activity.
              </p>
            )
          ) : null}
        </div>

        {(model.commandInvocations?.length ?? 0) > 0 ? (
          <section className={`${CARD} mt-6`} data-lti-command-review="">
            <p className={LABEL}>Command submissions</p>
            <h2 className="mt-2 text-lg">{terms.commandReviewHeading}</h2>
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
