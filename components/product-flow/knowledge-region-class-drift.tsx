"use client";

import { useMemo, useState } from "react";
import {
  CLASS_DRIFT_BAND_FILL,
  CLASS_DRIFT_CONSECUTIVE_WEEK_OPTIONS,
  CLASS_DRIFT_DEFAULT_CONSECUTIVE_WEEKS,
  CLASS_DRIFT_DEFAULT_UPPER_PERCENTILE,
  CLASS_DRIFT_MEDIAN_STROKE,
  CLASS_DRIFT_UPPER_PERCENTILE_OPTIONS,
  CLASS_DRIFT_UPPER_STROKE,
  clampClassDriftConsecutiveWeeks,
  clampClassDriftUpperPercentile,
  presentClassDriftView,
  type ClassDriftSeries,
} from "@/lib/demo/class-drift";

const WIDTH = 880;
const HEIGHT = 520;
const MARGIN = { top: 18, right: 118, bottom: 44, left: 58 };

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

const CONTROL =
  "h-7 min-h-7 border border-neutral-300 bg-white px-1.5 font-mono text-[11px] text-neutral-800 outline-none focus:border-neutral-600";

export function KnowledgeRegionClassDrift({ series }: { series: ClassDriftSeries }) {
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
  const plotTop = MARGIN.top;
  const plotBottom = HEIGHT - MARGIN.bottom;
  const plotLeft = MARGIN.left;
  const plotRight = WIDTH - MARGIN.right;
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8];

  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#f7f6f2] px-3 py-3 text-neutral-800 sm:px-4"
      data-knowledge-region-class-drift=""
    >
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <h2 className="min-w-0 text-[15px] font-medium leading-snug text-neutral-900 sm:text-base">
          Who is drifting away from the class, and since when
        </h2>
        <div
          className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1"
          data-knowledge-region-class-drift-controls=""
        >
          <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-neutral-500">
            Upper percentile
            <select
              className={CONTROL}
              value={upperPercentile}
              onChange={(event) =>
                setUpperPercentile(clampClassDriftUpperPercentile(event.target.value))
              }
              data-knowledge-region-class-drift-percentile=""
            >
              {CLASS_DRIFT_UPPER_PERCENTILE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-neutral-500">
            Consecutive weeks
            <select
              className={CONTROL}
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
      <svg
        className="mt-2 h-auto w-full max-h-[min(34rem,calc(100dvh-16rem))]"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Class drift: weekly distance from the class trajectory"
        data-knowledge-region-class-drift-chart=""
      >
        <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="#f7f6f2" />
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
              fill="#deddd8"
              opacity={0.85}
            />
            <text
              x={
                (xAt(view.midterm.from, view.weekCount) + xAt(view.midterm.to, view.weekCount)) / 2
              }
              y={plotTop + 16}
              textAnchor="middle"
              fill="#6b6b6b"
              fontSize={11}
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
              stroke="#e4e2dc"
              strokeWidth={1}
            />
            <text
              x={plotLeft - 8}
              y={yAt(tick, view.yMax) + 4}
              textAnchor="end"
              fill="#5c5c5c"
              fontSize={11}
            >
              {tick.toFixed(1)}
            </text>
          </g>
        ))}
        <text
          transform={`translate(16 ${(plotTop + plotBottom) / 2}) rotate(-90)`}
          textAnchor="middle"
          fill="#3f3f3f"
          fontSize={12}
        >
          Distance from the class trajectory
        </text>
        <path
          d={bandPath(view.weeks, view.band.lower, view.band.upper, view.weekCount, view.yMax)}
          fill={CLASS_DRIFT_BAND_FILL}
          fillOpacity={0.55}
          data-knowledge-region-class-drift-band=""
        />
        {view.students
          .filter((row) => row.role === "background")
          .map((row) => (
            <path
              key={row.id}
              d={linePath(view.weeks, row.distances, view.weekCount, view.yMax)}
              fill="none"
              stroke={row.color}
              strokeWidth={1}
              opacity={0.7}
              data-knowledge-region-class-drift-student={row.label}
            />
          ))}
        <path
          d={linePath(view.weeks, view.band.median, view.weekCount, view.yMax)}
          fill="none"
          stroke={CLASS_DRIFT_MEDIAN_STROKE}
          strokeWidth={2.6}
          data-knowledge-region-class-drift-median=""
        />
        <path
          d={linePath(view.weeks, view.band.upper, view.weekCount, view.yMax)}
          fill="none"
          stroke={CLASS_DRIFT_UPPER_STROKE}
          strokeWidth={1.4}
          strokeDasharray="5 4"
          data-knowledge-region-class-drift-upper=""
        />
        {view.students
          .filter((row) => row.role !== "background")
          .map((row) => (
            <g key={row.id} data-knowledge-region-class-drift-role={row.role}>
              <path
                d={linePath(view.weeks, row.distances, view.weekCount, view.yMax)}
                fill="none"
                stroke={row.color}
                strokeWidth={2}
                data-knowledge-region-class-drift-student={row.label}
              />
              {row.role === "flagged" && row.flagStartWeek != null ? (
                <circle
                  cx={xAt(row.flagStartWeek, view.weekCount)}
                  cy={yAt(row.distances[row.flagStartWeek - 1] ?? 0, view.yMax)}
                  r={5.5}
                  fill={row.color}
                  stroke="#1a1a1a"
                  strokeWidth={1.4}
                  data-knowledge-region-class-drift-flag-dot={row.label}
                />
              ) : null}
              {row.edgeLabel ? (
                <text
                  x={plotRight + 8}
                  y={yAt(row.distances[view.weekCount - 1] ?? 0, view.yMax) + 4}
                  fill={row.color}
                  fontSize={12}
                  fontWeight={600}
                  data-knowledge-region-class-drift-label={row.label}
                >
                  {row.edgeLabel}
                </text>
              ) : null}
            </g>
          ))}
        {view.weeks.map((week) => (
          <text
            key={week}
            x={xAt(week, view.weekCount)}
            y={plotBottom + 18}
            textAnchor="middle"
            fill="#5c5c5c"
            fontSize={11}
          >
            {week}
          </text>
        ))}
        <text
          x={(plotLeft + plotRight) / 2}
          y={HEIGHT - 8}
          textAnchor="middle"
          fill="#3f3f3f"
          fontSize={12}
        >
          Course week
        </text>
        <g data-knowledge-region-class-drift-legend="" transform={`translate(${plotLeft + 10} ${plotTop + 28})`}>
          <rect x={0} y={0} width={14} height={10} fill={CLASS_DRIFT_BAND_FILL} fillOpacity={0.7} />
          <text x={20} y={9} fill="#3f3f3f" fontSize={11}>
            {view.bandLegend}
          </text>
          <line
            x1={0}
            x2={14}
            y1={22}
            y2={22}
            stroke={CLASS_DRIFT_MEDIAN_STROKE}
            strokeWidth={2.6}
          />
          <text x={20} y={26} fill="#3f3f3f" fontSize={11}>
            Class median trajectory
          </text>
        </g>
      </svg>
      <p
        className="mt-1 text-[12px] leading-snug text-neutral-600"
        data-knowledge-region-class-drift-caption=""
      >
        {view.caption}
      </p>
    </div>
  );
}
