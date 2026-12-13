"use client";

import { useId, useState } from "react";
import { formatStudioHighDimDistance } from "@/lib/regions/knowledge-region-view";
import { placeLtiClusterWheel } from "@/lib/lti/activity-results-layout";
import type { LtiActivityResultsModel } from "@/lib/lti/activity-results";

const LABEL = "font-mono text-[10px] uppercase tracking-[2px] text-[var(--lti-subtle)]";
const CARD = "console-copy rounded-none p-5 sm:p-6";

function formatWhen(value: string | null): string {
  if (!value) return "—";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return "—";
  return new Date(ms).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

function formatDistance(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return formatStudioHighDimDistance(value);
}

export function LtiActivityResultsForbidden() {
  return (
    <main className="min-h-screen px-6 py-10" data-lti-activity-results-forbidden="">
      <div className="mx-auto max-w-2xl">
        <p className={LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">Course staff only</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">
          Results for this activity are available to instructors and administrators.
        </p>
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

export function LtiActivityResultsView({ model }: { model: LtiActivityResultsModel }) {
  const layout = placeLtiClusterWheel({ clusters: model.clusters, learners: model.learners });
  const titleId = useId();
  const descId = useId();
  const [tip, setTip] = useState<string | null>(null);
  const maxBar = Math.max(1, ...model.histogram.map((bin) => bin.count));
  const hasClusters = model.clusters.length > 0;
  const letterByIdentity = new Map(layout.marks.map((mark) => [mark.identity, mark.letter]));

  return (
    <main className="min-h-screen px-6 py-10" data-lti-activity-results="">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className={LABEL}>Uncertain Systems</p>
            <h1 className="mt-2 font-serif text-2xl">Verify your learning</h1>
            <p className="mt-1 text-sm text-[var(--lti-muted)]">{model.protocolName}</p>
          </div>
          <a className="lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium" href={model.previewHref}>
            Preview as a learner
          </a>
        </header>

        <section className={CARD} aria-labelledby={`${titleId}-table`}>
          <p className={LABEL}>Learners</p>
          <h2 id={`${titleId}-table`} className="mt-2 text-lg">
            Latest distance to the Uncertain Systems reference
          </h2>
          {model.learners.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--lti-muted)]">No learners from this LMS have opened the activity yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--lti-border)] text-[var(--lti-subtle)]">
                    <th className="py-2 pr-3 font-medium">Mark</th>
                    <th className="py-2 pr-3 font-medium">Learner</th>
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
                      <td className="py-2 pr-3">{letterByIdentity.get(row.identity) || "—"}</td>
                      <td className="py-2 pr-3">
                        <div>{row.displayName}</div>
                        {row.displayName !== row.lmsUserId ? (
                          <div className="text-xs text-[var(--lti-subtle)]">LMS id {row.lmsUserId}</div>
                        ) : null}
                      </td>
                      <td className="py-2 pr-3">{row.sessionCount}</td>
                      <td className="py-2 pr-3">{formatDistance(row.latestDistance)}</td>
                      <td className="py-2 pr-3">{formatDistance(row.averageDistance)}</td>
                      <td className="py-2 pr-3">{row.nearestClusterName || "—"}</td>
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
                on the wheel. The table and distance distribution still show learner results.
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
                          `${mark.label}: distance ${formatDistance(mark.distance)}, cluster ${mark.clusterName || "—"}`,
                        )
                      }
                      onMouseLeave={() => setTip(null)}
                      onFocus={() =>
                        setTip(
                          `${mark.label}: distance ${formatDistance(mark.distance)}, cluster ${mark.clusterName || "—"}`,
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

        {(model.commandInvocations?.length ?? 0) > 0 ? (
          <section className={CARD} data-lti-command-review="">
            <p className={LABEL}>Command submissions</p>
            <h2 className="mt-2 text-lg">What learners entered — not scored</h2>
            <p className="mt-1 text-sm text-[var(--lti-muted)]">
              These values are a private session record. They are not part of the embeddings path.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead>
                  <tr className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
                    <th className="py-2 pr-3">When</th>
                    <th className="py-2 pr-3">Learner</th>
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
