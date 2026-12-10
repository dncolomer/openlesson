"use client";

import { ArrowRight } from "lucide-react";
import type { DemoApproachesSummary } from "@/lib/demo/region-analytics";
import type { ClassDriftView } from "@/lib/demo/class-drift";

export function DemoApproaches({
  approaches,
  driftView,
  onSelectLearner,
  onOpenMap,
}: {
  approaches: DemoApproachesSummary;
  driftView: ClassDriftView | null;
  onSelectLearner: (identity: string) => void;
  onOpenMap: () => void;
}) {
  const maxCount = Math.max(1, ...approaches.rows.map((row) => row.learnerCount));
  const peakWeek = driftView
    ? driftView.band.upper.reduce(
        (best, val, idx) => (val > best.val ? { week: idx + 1, val } : best),
        { week: 1, val: 0 },
      )
    : null;

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
      data-demo-view="approaches"
    >
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--kr-ink)] sm:text-lg">
            Groups of approaches &amp; divergence points
          </h2>
          <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
            How traced learner runs compare against {approaches.rows.length} modeled exploration
            approaches ({approaches.totalLearnerRuns} runs across {approaches.uniqueLearners}{" "}
            learners).
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenMap}
          className="kr-control-btn inline-flex shrink-0 items-center gap-1.5 self-start px-3 py-1.5 text-xs font-medium sm:self-auto"
        >
          View on Region map
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left 7 cols: Distribution + breakdown table */}
        <div className="flex min-h-0 flex-col gap-4 lg:col-span-7">
          <div className="kr-card p-5">
            <h3 className="text-sm font-semibold text-[var(--kr-ink)]">
              Nearest approach distribution
            </h3>
            <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
              Share of learner runs closest to each approach centroid (L2 distance)
            </p>
            <div className="mt-5 space-y-4">
              {approaches.rows.map((row) => {
                const sharePct = Math.round(row.learnerShare * 100);
                const barWidth =
                  approaches.totalLearnerRuns > 0
                    ? Math.max(row.learnerCount > 0 ? 6 : 0, (row.learnerCount / maxCount) * 100)
                    : 0;
                return (
                  <div key={row.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--kr-ink)]">{row.name}</span>
                      <span className="font-mono text-[11px] tabular-nums text-[var(--kr-ink-secondary)]">
                        {row.learnerCount} {row.learnerCount === 1 ? "run" : "runs"} ({sharePct}%)
                        {row.medianDistance != null
                          ? ` · median L2 ${row.medianDistance.toFixed(2)}`
                          : ""}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--kr-bar-track)]">
                      <div
                        className="h-full rounded-full bg-[var(--kr-bar-fill)]"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="kr-card overflow-hidden">
            <div className="border-b border-[var(--kr-border)] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-[var(--kr-ink)]">Approach breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--kr-ink-muted)]">
                    <th className="px-5 py-2.5 font-medium">Approach</th>
                    <th className="px-3 py-2.5 text-right font-medium">Simulated</th>
                    <th className="px-3 py-2.5 text-right font-medium">Nearest runs</th>
                    <th className="px-3 py-2.5 text-right font-medium">Median L2</th>
                    <th className="px-5 py-2.5 text-right font-medium">Closest learner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--kr-border)]">
                  {approaches.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--kr-surface-subtle)]">
                      <td className="px-5 py-2.5 font-medium text-[var(--kr-ink)]">{row.name}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--kr-ink-secondary)]">
                        {row.simulatedCount}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--kr-ink)]">
                        {row.learnerCount}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--kr-ink-secondary)]">
                        {row.medianDistance != null ? row.medianDistance.toFixed(2) : "—"}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono">
                        {row.closestLearner ? (
                          <button
                            type="button"
                            onClick={() => onSelectLearner(row.closestLearner!)}
                            className="text-[var(--kr-accent-primary)] hover:underline"
                          >
                            {row.closestLearner}
                          </button>
                        ) : (
                          <span className="text-[var(--kr-ink-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Where the class diverges / gets stuck */}
        <div className="flex min-h-0 flex-col gap-4 lg:col-span-5">
          {peakWeek ? (
            <div className="kr-card p-5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]">
                Cohort inflection point
              </p>
              <h3 className="mt-1 text-sm font-semibold text-[var(--kr-ink)]">
                Peak class spread at week {peakWeek.week}
                {driftView?.midterm &&
                peakWeek.week >= Math.floor(driftView.midterm.from) &&
                peakWeek.week <= Math.ceil(driftView.midterm.to)
                  ? ` (${driftView.midterm.label})`
                  : ""}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--kr-ink-secondary)]">
                The 90th-percentile distance from the class trajectory peaks at{" "}
                <span className="font-mono font-medium text-[var(--kr-ink)]">
                  {peakWeek.val.toFixed(2)}
                </span>{" "}
                in week {peakWeek.week}, indicating where learners diverge most from the typical
                class path.
              </p>
            </div>
          ) : null}

          <div className="kr-card flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="border-b border-[var(--kr-border)] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-[var(--kr-ink)]">
                Highest-divergence learner runs
              </h3>
              <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
                Ranked by distance from the reference path and nearest approach centroid
              </p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--kr-ink-muted)]">
                    <th className="px-4 py-2 font-medium">Learner</th>
                    <th className="px-3 py-2 font-medium">Nearest approach</th>
                    <th className="px-4 py-2 text-right font-medium">L2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--kr-border)]">
                  {approaches.divergenceRows.slice(0, 12).map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--kr-surface-subtle)]">
                      <td className="px-4 py-2.5 font-mono">
                        <button
                          type="button"
                          onClick={() => onSelectLearner(row.identity)}
                          className="font-medium text-[var(--kr-accent-primary)] hover:underline"
                        >
                          {row.identity}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-[var(--kr-ink-secondary)]">
                        {row.nearestApproach || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--kr-ink)]">
                        {row.nearestApproachDistance != null
                          ? row.nearestApproachDistance.toFixed(2)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                  {approaches.divergenceRows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-[var(--kr-ink-muted)]">
                        No traced learner runs yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
