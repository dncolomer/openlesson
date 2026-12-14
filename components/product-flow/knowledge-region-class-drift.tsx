"use client";

import { useMemo, useState } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import {
  CLASS_DRIFT_CONSECUTIVE_WEEK_OPTIONS,
  CLASS_DRIFT_DEFAULT_CONSECUTIVE_WEEKS,
  CLASS_DRIFT_DEFAULT_UPPER_PERCENTILE,
  CLASS_DRIFT_UPPER_PERCENTILE_OPTIONS,
  clampClassDriftConsecutiveWeeks,
  clampClassDriftUpperPercentile,
  presentClassDriftView,
  type ClassDriftSeries,
  type ClassDriftStudentView,
} from "@/lib/demo/class-drift";
import { classDriftPalette, type RegionDemoTheme } from "@/lib/demo/region-theme";

const WIDTH = 960;
const HEIGHT = 520;
const MARGIN = { top: 22, right: 152, bottom: 52, left: 68 };

function xAt(week: number, weekCount: number): number {
  const inner = WIDTH - MARGIN.left - MARGIN.right;
  if (weekCount <= 1) return MARGIN.left;
  return MARGIN.left + ((week - 1) / (weekCount - 1)) * inner;
}

function yAt(distance: number, yMax: number): number {
  const inner = HEIGHT - MARGIN.top - MARGIN.bottom;
  const t = Math.min(1, Math.max(0, distance / yMax));
  return MARGIN.top + inner * (1 - t);
}

function linePath(weeks: number[], values: number[], weekCount: number, yMax: number): string {
  return weeks
    .map((week, index) => {
      const cmd = index === 0 ? "M" : "L";
      return `${cmd}${xAt(week, weekCount).toFixed(2)},${yAt(values[index] ?? 0, yMax).toFixed(2)}`;
    })
    .join(" ");
}

function bandPath(
  weeks: number[],
  lower: number[],
  upper: number[],
  weekCount: number,
  yMax: number,
): string {
  const top = weeks
    .map((week, index) => {
      const cmd = index === 0 ? "M" : "L";
      return `${cmd}${xAt(week, weekCount).toFixed(2)},${yAt(upper[index] ?? 0, yMax).toFixed(2)}`;
    })
    .join(" ");
  const bottom = [...weeks]
    .reverse()
    .map((week, index) => {
      const value = lower[weeks.length - 1 - index] ?? 0;
      return `L${xAt(week, weekCount).toFixed(2)},${yAt(value, yMax).toFixed(2)}`;
    })
    .join(" ");
  return `${top} ${bottom} Z`;
}

export function KnowledgeRegionClassDrift({
  series,
  theme = "light",
}: {
  series: ClassDriftSeries;
  theme?: RegionDemoTheme;
}) {
  const terms = useTerms();
  const [upperPercentile, setUpperPercentile] = useState(CLASS_DRIFT_DEFAULT_UPPER_PERCENTILE);
  const [consecutiveWeeks, setConsecutiveWeeks] = useState(CLASS_DRIFT_DEFAULT_CONSECUTIVE_WEEKS);
  const view = useMemo(
    () =>
      presentClassDriftView({
        series,
        upperPercentile,
        consecutiveWeeks,
      }),
    [series, upperPercentile, consecutiveWeeks],
  );
  const palette = useMemo(() => classDriftPalette(theme), [theme]);

  const studentStroke = useMemo(() => {
    const flagged = view.students.filter((row) => row.role === "flagged");
    const byId = new Map<string, string>();
    let fallbackIndex = 0;
    for (const row of flagged) {
      const preferred = palette.flagColorsByLabel[row.label];
      byId.set(
        row.id,
        preferred ?? palette.flagFallbackColors[fallbackIndex++ % palette.flagFallbackColors.length]!,
      );
    }
    return (row: ClassDriftStudentView) => {
      if (row.role === "recovered") return palette.recoveredStroke;
      if (row.role === "flagged") return byId.get(row.id) ?? row.color;
      return palette.backgroundStudentStroke;
    };
  }, [palette, view.students]);

  const plotTop = MARGIN.top;
  const plotBottom = HEIGHT - MARGIN.bottom;
  const plotLeft = MARGIN.left;
  const plotRight = WIDTH - MARGIN.right;
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8];
  const flaggedCount = view.students.filter((row) => row.role === "flagged").length;
  const recoveredCount = view.students.filter((row) => row.role === "recovered").length;

  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--kr-surface)] px-4 py-3.5 text-[var(--kr-ink)] sm:px-5 sm:py-4"
      data-knowledge-region-class-drift=""
    >
      <div className="flex shrink-0 min-w-0 flex-col gap-2.5 border-b border-[var(--kr-border)] pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="min-w-0 text-base font-medium leading-snug tracking-[-0.015em] text-[var(--kr-ink)] sm:text-lg">
            {terms.driftWhoHeading}
          </h2>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--kr-ink-muted)]">
            {terms.driftCountLine(
              view.students.length,
              view.weekCount,
              flaggedCount,
              upperPercentile,
              recoveredCount,
            )}
          </p>
        </div>
        <div
          className="flex shrink-0 flex-wrap items-center gap-3"
          data-knowledge-region-class-drift-controls=""
        >
          <label className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--kr-ink-muted)]">
            Upper percentile
            <select
              className="kr-select h-8 min-h-8 rounded-[2px] px-2 font-mono text-xs tabular-nums outline-none"
              value={upperPercentile}
              onChange={(event) =>
                setUpperPercentile(clampClassDriftUpperPercentile(event.target.value))
              }
              data-knowledge-region-class-drift-percentile=""
            >
              {CLASS_DRIFT_UPPER_PERCENTILE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}th
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--kr-ink-muted)]">
            Consecutive weeks
            <select
              className="kr-select h-8 min-h-8 rounded-[2px] px-2 font-mono text-xs tabular-nums outline-none"
              value={consecutiveWeeks}
              onChange={(event) =>
                setConsecutiveWeeks(clampClassDriftConsecutiveWeeks(event.target.value))
              }
              data-knowledge-region-class-drift-consecutive=""
            >
              {CLASS_DRIFT_CONSECUTIVE_WEEK_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center py-2">
        <svg
          className="h-full max-h-[min(40rem,calc(100dvh-13.5rem))] w-full"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={terms.driftAria}
          data-knowledge-region-class-drift-chart=""
        >
          <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill={palette.background} />
          {view.midterm ? (
            <g data-knowledge-region-class-drift-midterm="">
              <rect
                x={xAt(view.midterm.from, view.weekCount)}
                y={plotTop}
                width={Math.max(
                  0,
                  xAt(view.midterm.to, view.weekCount) - xAt(view.midterm.from, view.weekCount),
                )}
                height={plotBottom - plotTop}
                fill={palette.midtermFill}
                opacity={palette.midtermOpacity}
              />
              <text
                x={
                  (xAt(view.midterm.from, view.weekCount) + xAt(view.midterm.to, view.weekCount)) / 2
                }
                y={plotTop + 18}
                textAnchor="middle"
                fill={palette.midtermText}
                fontSize={11.5}
                fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                letterSpacing="0.06em"
              >
                {view.midterm.label}
              </text>
            </g>
          ) : null}

          {yTicks.map((tick) => (
            <g key={tick}>
              <line
                x1={plotLeft}
                x2={plotRight}
                y1={yAt(tick, view.yMax)}
                y2={yAt(tick, view.yMax)}
                stroke={tick === 0 ? palette.axisLineStroke : palette.gridStroke}
                strokeWidth={tick === 0 ? 1.15 : 1}
              />
              <text
                x={plotLeft - 10}
                y={yAt(tick, view.yMax) + 4}
                textAnchor="end"
                fill={palette.tickText}
                fontSize={12}
                fontFamily="var(--font-arch-mono), ui-monospace, monospace"
              >
                {tick.toFixed(1)}
              </text>
            </g>
          ))}

          <line
            x1={plotLeft}
            x2={plotLeft}
            y1={plotTop}
            y2={plotBottom}
            stroke={palette.axisLineStroke}
            strokeWidth={1}
          />

          <text
            transform={`translate(18 ${(plotTop + plotBottom) / 2}) rotate(-90)`}
            textAnchor="middle"
            fill={palette.axisLabelText}
            fontSize={13}
            fontWeight={500}
            fontFamily="var(--font-arch-sans), system-ui, sans-serif"
          >
            {terms.distanceFromTrajectory}
          </text>

          <path
            d={bandPath(view.weeks, view.band.lower, view.band.upper, view.weekCount, view.yMax)}
            fill={palette.bandFill}
            fillOpacity={palette.bandOpacity}
            data-knowledge-region-class-drift-band=""
          />

          {view.students
            .filter((row) => row.role === "background")
            .map((row) => (
              <path
                key={row.id}
                d={linePath(view.weeks, row.distances, view.weekCount, view.yMax)}
                fill="none"
                stroke={studentStroke(row)}
                strokeWidth={1}
                opacity={palette.backgroundStudentOpacity}
                data-knowledge-region-class-drift-student={row.label}
              />
            ))}

          <path
            d={linePath(view.weeks, view.band.median, view.weekCount, view.yMax)}
            fill="none"
            stroke={palette.medianStroke}
            strokeWidth={2.75}
            data-knowledge-region-class-drift-median=""
          />

          <path
            d={linePath(view.weeks, view.band.upper, view.weekCount, view.yMax)}
            fill="none"
            stroke={palette.upperStroke}
            strokeWidth={1.5}
            strokeDasharray="6 4"
            data-knowledge-region-class-drift-upper=""
          />

          {view.students
            .filter((row) => row.role !== "background")
            .map((row) => {
              const stroke = studentStroke(row);
              return (
                <g key={row.id} data-knowledge-region-class-drift-role={row.role}>
                  <path
                    d={linePath(view.weeks, row.distances, view.weekCount, view.yMax)}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={2.25}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    data-knowledge-region-class-drift-student={row.label}
                  >
                    <title>{row.edgeLabel || row.label}</title>
                  </path>
                  {row.role === "flagged" && row.flagStartWeek != null ? (
                    <circle
                      cx={xAt(row.flagStartWeek, view.weekCount)}
                      cy={yAt(row.distances[row.flagStartWeek - 1] ?? 0, view.yMax)}
                      r={5.75}
                      fill={stroke}
                      stroke={palette.flagDotStroke}
                      strokeWidth={1.75}
                      data-knowledge-region-class-drift-flag-dot={row.label}
                    />
                  ) : null}
                  {row.edgeLabel ? (
                    <text
                      x={plotRight + 10}
                      y={yAt(row.distances[view.weekCount - 1] ?? 0, view.yMax) + 4}
                      fill={stroke}
                      fontSize={12.5}
                      fontWeight={600}
                      fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                      data-knowledge-region-class-drift-label={row.label}
                    >
                      {row.edgeLabel}
                    </text>
                  ) : null}
                </g>
              );
            })}

          {view.weeks.map((week) => (
            <g key={week}>
              <line
                x1={xAt(week, view.weekCount)}
                x2={xAt(week, view.weekCount)}
                y1={plotBottom}
                y2={plotBottom + 5}
                stroke={palette.axisLineStroke}
                strokeWidth={1}
              />
              <text
                x={xAt(week, view.weekCount)}
                y={plotBottom + 21}
                textAnchor="middle"
                fill={palette.tickText}
                fontSize={12}
                fontFamily="var(--font-arch-mono), ui-monospace, monospace"
              >
                {week}
              </text>
            </g>
          ))}

          <text
            x={(plotLeft + plotRight) / 2}
            y={HEIGHT - 10}
            textAnchor="middle"
            fill={palette.axisLabelText}
            fontSize={13}
            fontWeight={500}
            fontFamily="var(--font-arch-sans), system-ui, sans-serif"
          >
            {terms.courseWeek}
          </text>

          <g
            data-knowledge-region-class-drift-legend=""
            transform={`translate(${plotLeft + 14} ${plotTop + 14})`}
          >
            <rect
              x={-8}
              y={-8}
              width={266}
              height={54}
              rx={2}
              fill={palette.legendFill}
              stroke={palette.legendStroke}
              strokeWidth={1}
            />
            <rect
              x={2}
              y={2}
              width={16}
              height={11}
              fill={palette.bandFill}
              fillOpacity={Math.min(0.85, palette.bandOpacity * 2.2)}
            />
            <text
              x={26}
              y={11.5}
              fill={palette.legendText}
              fontSize={11.5}
              fontFamily="var(--font-arch-sans), system-ui, sans-serif"
            >
              {view.bandLegend}
            </text>
            <line
              x1={2}
              x2={18}
              y1={28}
              y2={28}
              stroke={palette.medianStroke}
              strokeWidth={2.75}
            />
            <text
              x={26}
              y={32}
              fill={palette.legendText}
              fontSize={11.5}
              fontFamily="var(--font-arch-sans), system-ui, sans-serif"
            >
              {terms.classMedian}
            </text>
          </g>
        </svg>
      </div>

      <p
        className="shrink-0 border-t border-[var(--kr-border)] pt-2.5 text-xs leading-relaxed text-[var(--kr-ink-secondary)]"
        data-knowledge-region-class-drift-caption=""
      >
        {view.caption}
      </p>
    </div>
  );
}
