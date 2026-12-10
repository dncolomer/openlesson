"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import type { DemoLearnerPath } from "@/lib/demo/region-analytics";
import { classDriftPalette, type RegionDemoTheme } from "@/lib/demo/region-theme";
import { formatKnowledgeRegionTimestamp } from "@/lib/regions/knowledge-region-figure";

export function DemoLearnerPaths({
  paths,
  selectedIdentityKey,
  theme,
  onSelectIdentity,
  onOpenOnMap,
}: {
  paths: readonly DemoLearnerPath[];
  selectedIdentityKey: string;
  theme: RegionDemoTheme;
  onSelectIdentity: (key: string) => void;
  onOpenOnMap: (key: string) => void;
}) {
  const [query, setQuery] = useState("");
  const driftPal = classDriftPalette(theme);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return paths;
    return paths.filter(
      (row) =>
        row.identity.toLowerCase().includes(q) ||
        (row.latestApproach ?? "").toLowerCase().includes(q),
    );
  }, [paths, query]);

  const active =
    paths.find(
      (row) => row.key === selectedIdentityKey || row.identity === selectedIdentityKey,
    ) ??
    filtered[0] ??
    paths[0] ??
    null;

  const approachColor = theme === "light" ? "#1d4f91" : "#60a5fa";
  const aiColor = theme === "light" ? "#b91c1c" : "#f87171";

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden"
      data-demo-view="paths"
    >
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--kr-ink)] sm:text-lg">
            Individual learner paths over time
          </h2>
          <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
            Track how an individual learner&apos;s nearest approach and proximity to AI-only runs
            evolve across observations.
          </p>
        </div>
        {active ? (
          <button
            type="button"
            onClick={() => onOpenOnMap(active.key)}
            className="kr-control-btn inline-flex shrink-0 items-center gap-1.5 self-start px-3 py-1.5 text-xs font-medium sm:self-auto"
          >
            Open path on Region map
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left 4 cols: Searchable learner list */}
        <aside className="kr-card flex min-h-0 flex-col overflow-hidden lg:col-span-4">
          <div className="border-b border-[var(--kr-border)] p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--kr-ink-muted)]"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter learners…"
                className="kr-select h-8 w-full pl-8 pr-2.5 text-xs outline-none placeholder:text-[var(--kr-ink-muted)]"
              />
            </div>
          </div>
          <ul className="min-h-0 flex-1 divide-y divide-[var(--kr-border)] overflow-y-auto">
            {filtered.map((row) => {
              const isSelected = active?.key === row.key;
              return (
                <li key={row.key}>
                  <button
                    type="button"
                    onClick={() => onSelectIdentity(row.key)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${
                      isSelected
                        ? "bg-[var(--kr-accent-soft)]"
                        : "hover:bg-[var(--kr-surface-subtle)]"
                    }`}
                    data-demo-learner-row={row.identity}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-semibold text-[var(--kr-ink)]">
                        {row.identity}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--kr-ink-secondary)]">
                        {row.latestApproach || "No approach match"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="inline-flex rounded-full bg-[var(--kr-surface-subtle)] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[var(--kr-ink)]">
                        {row.steps.length} {row.steps.length === 1 ? "obs" : "obs"}
                      </span>
                      {row.latestAiDistance != null ? (
                        <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[var(--kr-ink-muted)]">
                          AI L2 {row.latestAiDistance.toFixed(2)}
                        </p>
                      ) : null}
                    </div>
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 ? (
              <li className="px-4 py-6 text-center text-xs text-[var(--kr-ink-muted)]">
                No matching learners.
              </li>
            ) : null}
          </ul>
        </aside>

        {/* Right 8 cols: Selected learner trajectory + observation table */}
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto lg:col-span-8">
          {active ? (
            <>
              {/* Learner summary strip */}
              <div className="kr-card grid shrink-0 grid-cols-2 gap-3 p-4 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] text-[var(--kr-ink-muted)]">Selected learner</p>
                  <p className="mt-1 truncate font-mono text-sm font-semibold text-[var(--kr-ink)]">
                    {active.identity}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--kr-ink-muted)]">Observations</p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--kr-ink)]">
                    {active.steps.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--kr-ink-muted)]">Latest nearest approach</p>
                  <p className="mt-1 truncate text-sm font-medium text-[var(--kr-ink)]">
                    {active.latestApproach || "—"}
                    {active.latestApproachDistance != null ? (
                      <span className="ml-1 font-mono text-xs text-[var(--kr-ink-secondary)]">
                        ({active.latestApproachDistance.toFixed(2)})
                      </span>
                    ) : null}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--kr-ink-muted)]">Latest nearest AI model</p>
                  <p className="mt-1 truncate text-sm font-medium text-[var(--kr-ink)]">
                    {active.latestAiModel ? active.latestAiModel.split("·")[0]?.trim() : "—"}
                    {active.latestAiDistance != null ? (
                      <span className="ml-1 font-mono text-xs text-[var(--kr-ink-secondary)]">
                        ({active.latestAiDistance.toFixed(2)})
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>

              {/* Trajectory chart */}
              <div className="kr-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--kr-ink)]">
                      Distance trajectory across observations
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
                      L2 distance from the learner&apos;s nearest approach centroid and nearest
                      AI-only model at each observation
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] text-[var(--kr-ink-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: approachColor }}
                        aria-hidden
                      />
                      Nearest approach L2
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: aiColor }}
                        aria-hidden
                      />
                      Nearest AI-only L2
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <svg
                    viewBox="0 0 700 220"
                    className="h-auto max-h-[230px] w-full"
                    role="img"
                    aria-label={`${active.identity} observation trajectory`}
                  >
                    {(() => {
                      const x0 = 54;
                      const x1 = 674;
                      const y0 = 20;
                      const y1 = 178;
                      const n = active.steps.length;
                      const vals = active.steps.flatMap((s) =>
                        [s.nearestApproachDistance, s.nearestAiDistance].filter(
                          (v): v is number => typeof v === "number" && Number.isFinite(v),
                        ),
                      );
                      const yMax = Math.max(1.6, ...vals.map((v) => v + 0.15));
                      const xAt = (idx: number) =>
                        n <= 1 ? (x0 + x1) / 2 : x0 + (idx / (n - 1)) * (x1 - x0);
                      const yAt = (v: number) =>
                        y0 + (1 - Math.min(1, Math.max(0, v / yMax))) * (y1 - y0);
                      const yTicks = [0, 0.4, 0.8, 1.2, 1.6].filter((t) => t <= yMax + 0.05);

                      const buildPath = (getter: (s: (typeof active.steps)[number]) => number | null) =>
                        active.steps
                          .map((s, idx) => {
                            const v = getter(s);
                            if (v == null) return null;
                            return { x: xAt(idx), y: yAt(v), v, step: s };
                          })
                          .filter((p): p is NonNullable<typeof p> => p !== null);

                      const approachPts = buildPath((s) => s.nearestApproachDistance);
                      const aiPts = buildPath((s) => s.nearestAiDistance);

                      return (
                        <>
                          {yTicks.map((tick) => (
                            <g key={tick}>
                              <line
                                x1={x0}
                                x2={x1}
                                y1={yAt(tick)}
                                y2={yAt(tick)}
                                stroke={tick === 0 ? driftPal.axisLineStroke : driftPal.gridStroke}
                                strokeWidth={1}
                              />
                              <text
                                x={x0 - 8}
                                y={yAt(tick) + 3.5}
                                textAnchor="end"
                                fill={driftPal.tickText}
                                fontSize={10.5}
                                fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                              >
                                {tick.toFixed(1)}
                              </text>
                            </g>
                          ))}
                          {approachPts.length > 1 ? (
                            <path
                              d={approachPts
                                .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                                .join(" ")}
                              fill="none"
                              stroke={approachColor}
                              strokeWidth={2.2}
                            />
                          ) : null}
                          {aiPts.length > 1 ? (
                            <path
                              d={aiPts
                                .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                                .join(" ")}
                              fill="none"
                              stroke={aiColor}
                              strokeWidth={2.2}
                              strokeDasharray="5 3"
                            />
                          ) : null}
                          {approachPts.map((p) => (
                            <g key={`ap-${p.step.id}`}>
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={4.5}
                                fill={approachColor}
                                stroke={driftPal.background}
                                strokeWidth={1.5}
                              />
                              <text
                                x={p.x}
                                y={p.y - 9}
                                textAnchor="middle"
                                fill={approachColor}
                                fontSize={10}
                                fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                              >
                                {p.v.toFixed(2)}
                              </text>
                            </g>
                          ))}
                          {aiPts.map((p) => (
                            <g key={`ai-${p.step.id}`}>
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={4.5}
                                fill={aiColor}
                                stroke={driftPal.background}
                                strokeWidth={1.5}
                              />
                              <text
                                x={p.x}
                                y={p.y + 15}
                                textAnchor="middle"
                                fill={aiColor}
                                fontSize={10}
                                fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                              >
                                {p.v.toFixed(2)}
                              </text>
                            </g>
                          ))}
                          {active.steps.map((step, idx) => (
                            <text
                              key={step.id}
                              x={xAt(idx)}
                              y={y1 + 18}
                              textAnchor="middle"
                              fill={driftPal.tickText}
                              fontSize={10.5}
                              fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                            >
                              Obs {step.index}
                            </text>
                          ))}
                          <text
                            x={(x0 + x1) / 2}
                            y={212}
                            textAnchor="middle"
                            fill={driftPal.axisLabelText}
                            fontSize={11.5}
                          >
                            Chronological observation
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              {/* Observation log table */}
              <div className="kr-card overflow-hidden">
                <div className="border-b border-[var(--kr-border)] px-5 py-3">
                  <h3 className="text-sm font-semibold text-[var(--kr-ink)]">
                    Observation log
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--kr-ink-muted)]">
                        <th className="px-4 py-2 font-medium">#</th>
                        <th className="px-3 py-2 font-medium">Timestamp</th>
                        <th className="px-3 py-2 font-medium">Nearest approach</th>
                        <th className="px-3 py-2 text-right font-medium">Approach L2</th>
                        <th className="px-3 py-2 font-medium">Nearest AI model</th>
                        <th className="px-4 py-2 text-right font-medium">AI L2</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--kr-border)]">
                      {active.steps.map((step) => (
                        <tr key={step.id} className="hover:bg-[var(--kr-surface-subtle)]">
                          <td className="px-4 py-2 font-mono tabular-nums text-[var(--kr-ink-muted)]">
                            {step.index}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-[var(--kr-ink-secondary)]">
                            {formatKnowledgeRegionTimestamp(step.createdAt)}
                          </td>
                          <td className="px-3 py-2 font-medium text-[var(--kr-ink)]">
                            {step.nearestApproach || "—"}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--kr-ink)]">
                            {step.nearestApproachDistance != null
                              ? step.nearestApproachDistance.toFixed(2)
                              : "—"}
                          </td>
                          <td className="px-3 py-2 text-[var(--kr-ink-secondary)]">
                            {step.nearestAiModel || "—"}
                          </td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums text-[var(--kr-ink)]">
                            {step.nearestAiDistance != null
                              ? step.nearestAiDistance.toFixed(2)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="kr-card p-6 text-sm text-[var(--kr-ink-muted)]">
              No learner observations are available in this region.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
