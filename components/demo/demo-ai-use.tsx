"use client";

import { ArrowRight } from "lucide-react";
import type { DemoAiUseSummary } from "@/lib/demo/region-analytics";
import {
  classDriftPalette,
  regionFigurePalette,
  type RegionDemoTheme,
} from "@/lib/demo/region-theme";
import { formatStudioHighDimDistance } from "@/lib/regions/knowledge-region-view";

export function DemoAiUse({
  summary,
  theme,
  onThresholdChange,
  onSelectLearner,
  onOpenPolarMap,
}: {
  summary: DemoAiUseSummary;
  theme: RegionDemoTheme;
  onThresholdChange: (next: number) => void;
  onSelectLearner: (identity: string) => void;
  onOpenPolarMap: () => void;
}) {
  const figPal = regionFigurePalette(theme);
  const driftPal = classDriftPalette(theme);
  const thresholdColor = theme === "light" ? "#b91c1c" : "#f87171";

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
      data-demo-view="ai_use"
    >
      {/* Header & threshold control */}
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--kr-ink)] sm:text-lg">
            How the learner used AI
          </h2>
          <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
            A separate reading of the same proof-of-work catalog: full outsourcing, a recall helper,
            or an operational helper. Lower distance means a closer match to that pattern.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="kr-card flex items-center gap-3 px-3.5 py-2 text-xs">
            <span className="font-medium text-[var(--kr-ink-secondary)]">Threshold</span>
            <input
              type="range"
              min={0.05}
              max={1.4}
              step={0.05}
              value={summary.threshold}
              onChange={(event) => onThresholdChange(Number(event.target.value))}
              className="w-28"
              data-demo-ai-use-threshold=""
            />
            <span className="w-14 text-right font-mono font-medium tabular-nums text-[var(--kr-ink)]">
              L2 {summary.threshold.toFixed(2)}
            </span>
          </label>
          <button
            type="button"
            onClick={onOpenPolarMap}
            className="kr-control-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium"
          >
            Polar map view
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>

      {/* Model summary cards */}
      <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {summary.models.map((model, idx) => {
          const dotColor = figPal.aiUseColors[idx % figPal.aiUseColors.length]!;
          return (
            <div key={model.id} className="kr-card px-4 py-3.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: dotColor }}
                  aria-hidden
                />
                <p className="truncate text-xs font-medium text-[var(--kr-ink)]">{model.label}</p>
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--kr-ink)]">
                {model.withinCount}
                <span className="ml-1.5 text-xs font-normal text-[var(--kr-ink-muted)]">
                  within L2 ≤ {summary.threshold.toFixed(2)}
                </span>
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--kr-ink-secondary)]">
                {model.nearestCount} nearest · median{" "}
                {model.medianDistance != null ? model.medianDistance.toFixed(2) : "—"}
              </p>
            </div>
          );
        })}
        <div className="kr-card px-4 py-3.5">
          <p className="text-xs font-medium text-[var(--kr-ink-muted)]">Far from all AI models</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--kr-ink)]">
            {summary.farCount}
            <span className="ml-1.5 text-xs font-normal text-[var(--kr-ink-muted)]">
              / {summary.points.length} runs
            </span>
          </p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--kr-ink-secondary)]">
            L2 &gt; {summary.threshold.toFixed(2)} from every model
          </p>
        </div>
      </div>

      {/* 1D Distance strip plot */}
      <div className="kr-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--kr-ink)]">
              Distance distribution by nearest AI model
            </h3>
            <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">
              Each marker is a traced run; points left of the dashed line fall within the L2
              threshold. Click any learner marker to open its path.
            </p>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px] text-[var(--kr-ink-secondary)]">
            <span>
              <span className="font-semibold text-[var(--kr-ink)]">{summary.withinCount}</span>{" "}
              within threshold
            </span>
            <span>
              <span className="font-semibold text-[var(--kr-ink)]">{summary.farCount}</span> far
            </span>
          </div>
        </div>

        <div className="mt-4">
          <svg
            viewBox="0 0 920 220"
            className="h-auto max-h-[250px] w-full"
            role="img"
            aria-label="L2 distance strip plot by AI model"
          >
            {(() => {
              const left = 215;
              const right = 890;
              const top = 34;
              const rowStep = Math.min(48, Math.max(36, 130 / Math.max(1, summary.models.length)));
              const bottomY = top + (Math.max(1, summary.models.length) - 1) * rowStep + 26;
              const xOf = (d: number) =>
                left + Math.min(1, Math.max(0, d / summary.maxDistance)) * (right - left);
              const ticks = [0, 0.25, 0.5, 0.75, 1.0, 1.25].filter(
                (t) => t <= summary.maxDistance + 0.05,
              );
              const threshX = xOf(summary.threshold);

              return (
                <>
                  {/* Shaded close zone */}
                  <rect
                    x={left}
                    y={top - 16}
                    width={Math.max(0, threshX - left)}
                    height={bottomY - (top - 16)}
                    fill={thresholdColor}
                    fillOpacity={theme === "light" ? 0.05 : 0.09}
                  />
                  {/* Vertical grid ticks */}
                  {ticks.map((tick) => (
                    <g key={tick}>
                      <line
                        x1={xOf(tick)}
                        x2={xOf(tick)}
                        y1={top - 16}
                        y2={bottomY}
                        stroke={driftPal.gridStroke}
                        strokeWidth={1}
                      />
                      <text
                        x={xOf(tick)}
                        y={bottomY + 16}
                        textAnchor="middle"
                        fill={driftPal.tickText}
                        fontSize={11}
                        fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                      >
                        {tick.toFixed(2)}
                      </text>
                    </g>
                  ))}
                  {/* Threshold line */}
                  <line
                    x1={threshX}
                    x2={threshX}
                    y1={16}
                    y2={bottomY}
                    stroke={thresholdColor}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                  />
                  <text
                    x={threshX}
                    y={11}
                    textAnchor="middle"
                    fill={thresholdColor}
                    fontSize={10.5}
                    fontWeight={600}
                    fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                  >
                    Threshold {summary.threshold.toFixed(2)}
                  </text>

                  {/* Model rows & dots */}
                  {summary.models.map((model, idx) => {
                    const y = top + idx * rowStep;
                    const color = figPal.aiUseColors[idx % figPal.aiUseColors.length]!;
                    const pts = summary.points.filter(
                      (p) => p.nearestModelId === model.id || p.nearestModelLabel === model.label,
                    );
                    return (
                      <g key={model.id}>
                        <line
                          x1={left}
                          x2={right}
                          y1={y}
                          y2={y}
                          stroke={driftPal.axisLineStroke}
                          strokeWidth={1}
                          strokeOpacity={0.5}
                        />
                        <text
                          x={left - 14}
                          y={y + 4}
                          textAnchor="end"
                          fill={driftPal.axisLabelText}
                          fontSize={12}
                          fontWeight={500}
                        >
                          {model.label}
                        </text>
                        {pts.map((pt, pIdx) => {
                          const jitterY = ((pIdx % 3) - 1) * 5;
                          const isLearner =
                            pt.pointKind === "analysis" || pt.pointKind === "cohort";
                          return (
                            <g
                              key={pt.id}
                              className={isLearner ? "cursor-pointer" : undefined}
                              onClick={() => {
                                if (isLearner) onSelectLearner(pt.identity);
                              }}
                            >
                              <circle
                                cx={xOf(pt.distance)}
                                cy={y + jitterY}
                                r={pt.withinThreshold ? 5.5 : 4.5}
                                fill={pt.withinThreshold ? color : figPal.pointFar}
                                stroke={driftPal.background}
                                strokeWidth={1.2}
                              >
                                <title>
                                  {pt.identity} · {model.label} · L2{" "}
                                  {formatStudioHighDimDistance(pt.distance)}
                                </title>
                              </circle>
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}

                  <text
                    x={(left + right) / 2}
                    y={bottomY + 36}
                    textAnchor="middle"
                    fill={driftPal.axisLabelText}
                    fontSize={12}
                    fontWeight={500}
                  >
                    L2 distance to nearest AI-only model (0.0 = identical to AI-only centroid)
                  </text>
                </>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* Run proximity table */}
      <div className="kr-card overflow-hidden">
        <div className="border-b border-[var(--kr-border)] px-5 py-3">
          <h3 className="text-sm font-semibold text-[var(--kr-ink)]">
            Closest runs by L2 distance
          </h3>
        </div>
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--kr-ink-muted)]">
                <th className="px-5 py-2.5 font-medium">Run / Learner</th>
                <th className="px-3 py-2.5 font-medium">Nearest AI model</th>
                <th className="px-3 py-2.5 text-right font-medium">L2 distance</th>
                <th className="px-5 py-2.5 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--kr-border)]">
              {summary.points.slice(0, 20).map((pt) => {
                const isLearner = pt.pointKind === "analysis" || pt.pointKind === "cohort";
                return (
                  <tr key={pt.id} className="hover:bg-[var(--kr-surface-subtle)]">
                    <td className="px-5 py-2 font-mono">
                      {isLearner ? (
                        <button
                          type="button"
                          onClick={() => onSelectLearner(pt.identity)}
                          className="font-medium text-[var(--kr-accent-primary)] hover:underline"
                        >
                          {pt.identity}
                        </button>
                      ) : (
                        <span className="text-[var(--kr-ink-secondary)]">{pt.identity}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-[var(--kr-ink)]">
                      {pt.nearestModelLabel || "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--kr-ink)]">
                      {pt.distance.toFixed(2)}
                    </td>
                    <td className="px-5 py-2 text-right">
                      {pt.withinThreshold ? (
                        <span className="inline-flex rounded-full bg-[var(--kr-warn-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--kr-warn)]">
                          Within threshold
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[var(--kr-surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--kr-ink-muted)]">
                          Far from AI
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
