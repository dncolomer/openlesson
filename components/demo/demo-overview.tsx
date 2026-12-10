"use client";

import { ArrowRight } from "lucide-react";
import type { DemoOverviewSummary, DemoTabId } from "@/lib/demo/region-analytics";
import {
  classDriftPalette,
  regionFigurePalette,
  type RegionDemoTheme,
} from "@/lib/demo/region-theme";
import { formatStudioHighDimDistance } from "@/lib/regions/knowledge-region-view";

function driftLinePath(
  weeks: number[],
  values: number[],
  weekCount: number,
  yMax: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
): string {
  return weeks
    .map((week, idx) => {
      const x = weekCount <= 1 ? x0 : x0 + ((week - 1) / (weekCount - 1)) * (x1 - x0);
      const t = Math.min(1, Math.max(0, (values[idx] ?? 0) / yMax));
      const y = y0 + (1 - t) * (y1 - y0);
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function driftBandPath(
  weeks: number[],
  lower: number[],
  upper: number[],
  weekCount: number,
  yMax: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
): string {
  const top = weeks
    .map((week, idx) => {
      const x = weekCount <= 1 ? x0 : x0 + ((week - 1) / (weekCount - 1)) * (x1 - x0);
      const t = Math.min(1, Math.max(0, (upper[idx] ?? 0) / yMax));
      const y = y0 + (1 - t) * (y1 - y0);
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const bottom = [...weeks]
    .reverse()
    .map((week, idx) => {
      const orig = weeks.length - 1 - idx;
      const x = weekCount <= 1 ? x0 : x0 + ((week - 1) / (weekCount - 1)) * (x1 - x0);
      const t = Math.min(1, Math.max(0, (lower[orig] ?? 0) / yMax));
      const y = y0 + (1 - t) * (y1 - y0);
      return `L${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return `${top} ${bottom} Z`;
}

export function DemoOverview({
  summary,
  theme,
  onNavigate,
}: {
  summary: DemoOverviewSummary;
  theme: RegionDemoTheme;
  onNavigate: (tab: DemoTabId) => void;
}) {
  const driftPal = classDriftPalette(theme);
  const figPal = regionFigurePalette(theme);
  const { driftView, approaches, aiUse, learnerPaths } = summary;
  const maxApproachCount = Math.max(1, ...approaches.rows.map((row) => row.learnerCount));

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
      data-demo-view="overview"
    >
      {/* Headline KPI strip */}
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="kr-card px-4 py-2.5">
          <p className="text-xs font-medium text-[var(--kr-ink-muted)]">Class cohort</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--kr-ink)]">
            {summary.cohortCount}
          </p>
          <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
            {summary.weekCount > 0
              ? `${summary.weekCount} course weeks · ${approaches.totalLearnerRuns} traced runs`
              : `${approaches.totalLearnerRuns} traced runs`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("drift")}
          className="kr-card px-4 py-2.5 text-left transition hover:border-[var(--kr-border-strong)]"
        >
          <p className="text-xs font-medium text-[var(--kr-ink-muted)]">Sustained drift</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--kr-ink)]">
              {summary.flaggedCount}
            </span>
            {summary.recoveredCount > 0 ? (
              <span className="rounded-full bg-[var(--kr-ok-soft)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--kr-ok)]">
                {summary.recoveredCount} recovered
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-[var(--kr-ink-secondary)]">
            ≥ 2 consecutive weeks above 90th pct
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("approaches")}
          className="kr-card px-4 py-2.5 text-left transition hover:border-[var(--kr-border-strong)]"
        >
          <p className="text-xs font-medium text-[var(--kr-ink-muted)]">Primary approach group</p>
          <p className="mt-1.5 truncate text-xl font-semibold text-[var(--kr-ink)]">
            {approaches.primaryApproach?.name || "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--kr-ink-secondary)]">
            {approaches.rows.length} modeled approaches
            {approaches.primaryApproach?.medianDistance != null
              ? ` · median L2 ${approaches.primaryApproach.medianDistance.toFixed(2)}`
              : ""}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("ai_use")}
          className="kr-card px-4 py-2.5 text-left transition hover:border-[var(--kr-border-strong)]"
        >
          <p className="text-xs font-medium text-[var(--kr-ink-muted)]">Close to AI-only runs</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--kr-ink)]">
            {aiUse.withinCount}{" "}
            <span className="text-base font-normal text-[var(--kr-ink-muted)]">
              / {aiUse.points.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--kr-ink-secondary)]">
            Within L2 ≤ {aiUse.threshold.toFixed(2)} across {aiUse.models.length} models
          </p>
        </button>
      </div>

      {/* Main 7:5 analytical grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left 7 cols: Class drift + Where the class diverges */}
        <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
          {driftView ? (
            <div className="kr-card flex min-h-0 flex-1 flex-col justify-between p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--kr-ink)]">
                    Class drift over the term
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
                    Weekly distance from the class trajectory (10th–90th percentile band)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("drift")}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--kr-accent-primary)] hover:underline"
                >
                  Explore Class drift
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>

              <div className="my-1.5 min-h-[160px] flex-1">
                <svg
                  viewBox="0 0 700 265"
                  className="h-full max-h-[260px] w-full"
                  preserveAspectRatio="xMidYMid meet"
                  role="img"
                  aria-label="Class drift overview chart"
                >
                  {(() => {
                    const x0 = 48;
                    const x1 = 590;
                    const y0 = 16;
                    const y1 = 224;
                    const wc = driftView.weekCount;
                    const xPos = (w: number) =>
                      wc <= 1 ? x0 : x0 + ((w - 1) / (wc - 1)) * (x1 - x0);
                    const yPos = (d: number) =>
                      y0 + (1 - Math.min(1, Math.max(0, d / driftView.yMax))) * (y1 - y0);
                    return (
                      <>
                        {driftView.midterm ? (
                          <g>
                            <rect
                              x={xPos(driftView.midterm.from)}
                              y={y0}
                              width={Math.max(
                                0,
                                xPos(driftView.midterm.to) - xPos(driftView.midterm.from),
                              )}
                              height={y1 - y0}
                              fill={driftPal.midtermFill}
                              opacity={driftPal.midtermOpacity}
                            />
                            <text
                              x={(xPos(driftView.midterm.from) + xPos(driftView.midterm.to)) / 2}
                              y={y0 + 14}
                              textAnchor="middle"
                              fill={driftPal.midtermText}
                              fontSize={10.5}
                              fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                            >
                              {driftView.midterm.label}
                            </text>
                          </g>
                        ) : null}
                        {[0, 0.2, 0.4, 0.6, 0.8].map((tick) => (
                          <g key={tick}>
                            <line
                              x1={x0}
                              x2={x1}
                              y1={yPos(tick)}
                              y2={yPos(tick)}
                              stroke={tick === 0 ? driftPal.axisLineStroke : driftPal.gridStroke}
                              strokeWidth={1}
                            />
                            <text
                              x={x0 - 8}
                              y={yPos(tick) + 3.5}
                              textAnchor="end"
                              fill={driftPal.tickText}
                              fontSize={10.5}
                              fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                            >
                              {tick.toFixed(1)}
                            </text>
                          </g>
                        ))}
                        <path
                          d={driftBandPath(
                            driftView.weeks,
                            driftView.band.lower,
                            driftView.band.upper,
                            wc,
                            driftView.yMax,
                            x0,
                            x1,
                            y0,
                            y1,
                          )}
                          fill={driftPal.bandFill}
                          fillOpacity={driftPal.bandOpacity}
                        />
                        {driftView.students
                          .filter((row) => row.role === "background")
                          .map((row) => (
                            <path
                              key={row.id}
                              d={driftLinePath(
                                driftView.weeks,
                                row.distances,
                                wc,
                                driftView.yMax,
                                x0,
                                x1,
                                y0,
                                y1,
                              )}
                              fill="none"
                              stroke={driftPal.backgroundStudentStroke}
                              strokeWidth={0.9}
                              opacity={driftPal.backgroundStudentOpacity}
                            />
                          ))}
                        <path
                          d={driftLinePath(
                            driftView.weeks,
                            driftView.band.median,
                            wc,
                            driftView.yMax,
                            x0,
                            x1,
                            y0,
                            y1,
                          )}
                          fill="none"
                          stroke={driftPal.medianStroke}
                          strokeWidth={2.4}
                        />
                        <path
                          d={driftLinePath(
                            driftView.weeks,
                            driftView.band.upper,
                            wc,
                            driftView.yMax,
                            x0,
                            x1,
                            y0,
                            y1,
                          )}
                          fill="none"
                          stroke={driftPal.upperStroke}
                          strokeWidth={1.3}
                          strokeDasharray="5 4"
                        />
                        {driftView.students
                          .filter((row) => row.role !== "background")
                          .map((row) => {
                            const stroke =
                              row.role === "recovered"
                                ? driftPal.recoveredStroke
                                : driftPal.flagColorsByLabel[row.label] ?? row.color;
                            return (
                              <g key={row.id}>
                                <path
                                  d={driftLinePath(
                                    driftView.weeks,
                                    row.distances,
                                    wc,
                                    driftView.yMax,
                                    x0,
                                    x1,
                                    y0,
                                    y1,
                                  )}
                                  fill="none"
                                  stroke={stroke}
                                  strokeWidth={2}
                                />
                                {row.role === "flagged" && row.flagStartWeek != null ? (
                                  <circle
                                    cx={xPos(row.flagStartWeek)}
                                    cy={yPos(row.distances[row.flagStartWeek - 1] ?? 0)}
                                    r={4.5}
                                    fill={stroke}
                                    stroke={driftPal.flagDotStroke}
                                    strokeWidth={1.5}
                                  />
                                ) : null}
                                {row.edgeLabel ? (
                                  <text
                                    x={x1 + 8}
                                    y={yPos(row.distances[wc - 1] ?? 0) + 3.5}
                                    fill={stroke}
                                    fontSize={10.5}
                                    fontWeight={600}
                                    fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                                  >
                                    {row.edgeLabel}
                                  </text>
                                ) : null}
                              </g>
                            );
                          })}
                        {driftView.weeks.map((week) => (
                          <text
                            key={week}
                            x={xPos(week)}
                            y={y1 + 16}
                            textAnchor="middle"
                            fill={driftPal.tickText}
                            fontSize={10}
                            fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                          >
                            {week}
                          </text>
                        ))}
                        <text
                          x={(x0 + x1) / 2}
                          y={258}
                          textAnchor="middle"
                          fill={driftPal.axisLabelText}
                          fontSize={11}
                        >
                          Course week
                        </text>
                      </>
                    );
                  })()}
                </svg>
              </div>

              <p className="border-t border-[var(--kr-border)] pt-2.5 text-xs text-[var(--kr-ink-secondary)]">
                {driftView.caption}
              </p>
            </div>
          ) : null}

          {/* Where the class diverges / quick drill-downs */}
          <div className="kr-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[var(--kr-ink)]">
                Where the class diverges &amp; individual paths
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--kr-ink-secondary)]">
                {summary.midtermUpperPeak != null
                  ? `The 90th-percentile band widens to ${summary.midtermUpperPeak.toFixed(2)} at Midterm. `
                  : ""}
                Inspect {learnerPaths.length} tracked learner{" "}
                {learnerPaths.length === 1 ? "path" : "paths"} over time or open the interactive
                region map.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("paths")}
                className="kr-control-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
              >
                Learner paths
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("map")}
                className="kr-control-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
              >
                Region map
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Approaches + AI-use proximity */}
        <div className="flex min-h-0 flex-col gap-3 lg:col-span-5">
          {/* Groups of approaches */}
          <div className="kr-card p-3.5 sm:p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--kr-ink)]">
                  Groups of approaches
                </h2>
                <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
                  Learner runs grouped by nearest modeled approach
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("approaches")}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--kr-accent-primary)] hover:underline"
              >
                Details
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {approaches.rows.map((row) => {
                const widthPct =
                  approaches.totalLearnerRuns > 0
                    ? Math.max(row.learnerCount > 0 ? 8 : 0, (row.learnerCount / maxApproachCount) * 100)
                    : 0;
                return (
                  <div key={row.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[var(--kr-ink)]">{row.name}</span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--kr-ink-secondary)]">
                        {row.learnerCount} {row.learnerCount === 1 ? "run" : "runs"}
                        {row.medianDistance != null ? ` · L2 ${row.medianDistance.toFixed(2)}` : ""}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--kr-bar-track)]">
                      <div
                        className="h-full rounded-full bg-[var(--kr-bar-fill)] transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Closeness to AI-only runs */}
          <div className="kr-card flex min-h-0 flex-1 flex-col justify-between p-3.5 sm:p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--kr-ink)]">
                  Closeness to AI-only runs
                </h2>
                <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
                  L2 distance to nearest AI model (threshold {aiUse.threshold.toFixed(2)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("ai_use")}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--kr-accent-primary)] hover:underline"
              >
                Explore AI use
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>

            {aiUse.models.length ? (
              <div className="mt-3">
                <svg
                  viewBox="0 0 460 148"
                  className="h-auto w-full"
                  role="img"
                  aria-label="L2 distance to nearest AI model"
                >
                  {(() => {
                    const left = 132;
                    const right = 446;
                    const top = 26;
                    const rowStep = Math.min(34, Math.max(26, 92 / Math.max(1, aiUse.models.length)));
                    const xOf = (d: number) =>
                      left + Math.min(1, Math.max(0, d / aiUse.maxDistance)) * (right - left);
                    const threshX = xOf(aiUse.threshold);
                    const bottomY = top + (aiUse.models.length - 1) * rowStep + 18;
                    return (
                      <>
                        <line
                          x1={threshX}
                          x2={threshX}
                          y1={14}
                          y2={bottomY}
                          stroke={theme === "light" ? "#b91c1c" : "#f87171"}
                          strokeWidth={1.25}
                          strokeDasharray="4 3"
                        />
                        <text
                          x={threshX}
                          y={10}
                          textAnchor="middle"
                          fill={theme === "light" ? "#b91c1c" : "#f87171"}
                          fontSize={9.5}
                          fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                        >
                          L2 {aiUse.threshold.toFixed(2)}
                        </text>
                        {aiUse.models.map((model, idx) => {
                          const y = top + idx * rowStep;
                          const color = figPal.aiUseColors[idx % figPal.aiUseColors.length]!;
                          const pts = aiUse.points.filter(
                            (p) => p.nearestModelId === model.id || p.nearestModelLabel === model.label,
                          );
                          const shortLabel = model.label.split("·")[0]?.trim() || model.label;
                          return (
                            <g key={model.id}>
                              <line
                                x1={left}
                                x2={right}
                                y1={y}
                                y2={y}
                                stroke={driftPal.gridStroke}
                                strokeWidth={1}
                              />
                              <text
                                x={left - 10}
                                y={y + 4}
                                textAnchor="end"
                                fill={driftPal.axisLabelText}
                                fontSize={11}
                              >
                                {shortLabel}
                              </text>
                              {pts.map((pt) => (
                                <circle
                                  key={pt.id}
                                  cx={xOf(pt.distance)}
                                  cy={y}
                                  r={pt.withinThreshold ? 4.5 : 3.8}
                                  fill={pt.withinThreshold ? color : figPal.pointFar}
                                  stroke={pt.withinThreshold ? driftPal.background : "none"}
                                  strokeWidth={1}
                                >
                                  <title>
                                    {pt.identity} · {formatStudioHighDimDistance(pt.distance)}
                                  </title>
                                </circle>
                              ))}
                            </g>
                          );
                        })}
                        <text
                          x={left}
                          y={bottomY + 14}
                          fill={driftPal.tickText}
                          fontSize={9.5}
                          fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                        >
                          0.0 (AI-only)
                        </text>
                        <text
                          x={right}
                          y={bottomY + 14}
                          textAnchor="end"
                          fill={driftPal.tickText}
                          fontSize={9.5}
                          fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                        >
                          {aiUse.maxDistance.toFixed(2)} (far)
                        </text>
                      </>
                    );
                  })()}
                </svg>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[var(--kr-ink-muted)]">
                No AI-use models are configured in this region.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
