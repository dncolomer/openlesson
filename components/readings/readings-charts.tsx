"use client";

import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Hammer,
  Lightbulb,
  Scale,
  ScanSearch,
  Sparkles,
  Timer,
} from "lucide-react";
import {
  countDistanceBands,
  formatDistanceBandRange,
} from "@/lib/readings/distance-bands";
import {
  formatStoredDistance,
  orderedFamilyTypeCounts,
  TAXONOMY_TYPE_ORDER,
  taxonomyTypeLabel,
  type ClassFamilySummary,
  type ClassMaturitySummary,
  type ClassSkillsModelSummary,
  type TaxonomyFamilyView,
} from "@/lib/readings/three-readings";
import {
  MENTAL_MODEL_MATURITY_DEFINITIONS,
  skillsModelUnlockCopy,
  type SkillsModelReading,
} from "@/lib/readings/v4-axes";

const TRACK = "h-2.5 w-full overflow-hidden rounded-none bg-[var(--kr-bar-track)]";
const FILL = "h-full bg-[var(--kr-bar-fill)]";

export type DistanceBin = {
  start: number;
  end: number;
  count: number;
};

export function distanceDistributionBins(
  values: readonly (number | null | undefined)[],
  binCount = 6,
): DistanceBin[] {
  const scored = values
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0)
    .sort((a, b) => a - b);
  if (!scored.length) return [];
  const count = Math.max(1, Math.min(binCount, scored.length === 1 ? 1 : binCount));
  const min = 0;
  const max = Math.max(scored[scored.length - 1]!, 0.01);
  const span = max - min || 1;
  const bins: DistanceBin[] = [];
  for (let i = 0; i < count; i += 1) {
    const start = min + (span * i) / count;
    const end = i === count - 1 ? max : min + (span * (i + 1)) / count;
    bins.push({ start, end, count: 0 });
  }
  for (const value of scored) {
    let index = count === 1 ? 0 : Math.floor(((value - min) / span) * count);
    if (index >= count) index = count - 1;
    if (index < 0) index = 0;
    bins[index]!.count += 1;
  }
  return bins;
}

const BLOOM_LEVELS: readonly {
  id: string;
  blurb: string;
  Icon: LucideIcon;
}[] = [
  { id: "remember", blurb: "Recall facts and terms", Icon: BookOpen },
  { id: "understand", blurb: "Explain ideas in your own words", Icon: Lightbulb },
  { id: "apply", blurb: "Use the idea in a situation", Icon: Hammer },
  { id: "analyse", blurb: "Break the work into parts", Icon: ScanSearch },
  { id: "evaluate", blurb: "Judge quality and fit", Icon: Scale },
  { id: "create", blurb: "Make something new", Icon: Sparkles },
];

const AI_USE_GROUPS: readonly {
  id: string;
  subtitle: string;
  Icon: LucideIcon;
}[] = [
  { id: "content", subtitle: "What role AI played in the work", Icon: Bot },
  { id: "agency", subtitle: "When AI entered the process", Icon: Timer },
  { id: "critique", subtitle: "How the group treated AI output", Icon: CheckCircle2 },
];

function peopleLine(count: number): string {
  return count === 1 ? "1 person" : `${count} people`;
}

function shareLabel(count: number, total: number): string {
  if (total <= 0 || count <= 0) return "0%";
  return `${Math.round((count / total) * 100)}%`;
}

export function CountBars({
  rows,
  total,
  emptyCopy = "Not yet",
}: {
  rows: readonly { id: string; label: string; count: number }[];
  total: number;
  emptyCopy?: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.count), total);
  if (!rows.length) {
    return <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">{emptyCopy}</p>;
  }
  return (
    <ul className="mt-3 space-y-2.5" data-readings-count-bars="">
      {rows.map((row) => {
        const width = Math.max(row.count > 0 ? 4 : 0, (row.count / max) * 100);
        const people = row.count === 1 ? "1 person" : `${row.count} people`;
        return (
          <li key={row.id} data-readings-bar={row.id} data-three-readings-type={row.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-[var(--kr-ink)]">{row.label}</span>
              <span className="font-mono text-[var(--kr-ink-secondary)]">
                {people}
              </span>
            </div>
            <div className={`${TRACK} mt-1`} aria-hidden>
              <div className={FILL} style={{ width: `${width}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function FamilyDistribution({ family }: { family: ClassFamilySummary }) {
  const rows = orderedFamilyTypeCounts(family);
  const peopleTotal = family.storedCount;
  return (
    <div
      className="border-t border-[var(--kr-border)] py-4 first:border-t-0 first:pt-0"
      data-three-readings-family={family.id}
      data-readings-family-chart={family.id}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-[var(--kr-ink)]">{family.label}</p>
        <p className="text-sm text-[var(--kr-ink-secondary)]">
          {peopleTotal === 0 ? "Not yet" : peopleTotal === 1 ? "1 person" : `${peopleTotal} people`}
        </p>
      </div>
      {peopleTotal === 0 && family.types.length === 0 ? (
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">Not yet</p>
      ) : (
        <CountBars
          rows={rows.map((row) => ({
            id: row.id,
            label: row.label,
            count: row.count,
          }))}
          total={peopleTotal}
        />
      )}
      {family.uncertainCount > 0 ? (
        <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">Inconclusive · {family.uncertainCount}</p>
      ) : null}
    </div>
  );
}

export function BloomTaxonomyView({ family }: { family: ClassFamilySummary }) {
  const counts = new Map(orderedFamilyTypeCounts(family).map((row) => [row.id, row]));
  const total = family.storedCount;
  const max = Math.max(1, ...[...counts.values()].map((row) => row.count), total);
  return (
    <div data-three-readings-family="bloom" data-readings-family-chart="bloom" data-bloom-taxonomy="">
      <div
        className="mb-4 flex h-3 w-full overflow-hidden border border-[var(--kr-border)] bg-[var(--kr-bar-track)]"
        aria-hidden
        data-bloom-progression=""
      >
        {BLOOM_LEVELS.map((level) => {
          const count = counts.get(level.id)?.count ?? 0;
          return (
            <div
              key={level.id}
              className="h-full min-w-0 flex-1 border-r border-[var(--kr-border)] last:border-r-0"
              style={{
                backgroundColor:
                  count > 0 ? "var(--kr-bar-fill)" : "var(--kr-bar-track)",
                opacity: count > 0 ? Math.max(0.28, count / max) : 1,
              }}
            />
          );
        })}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {BLOOM_LEVELS.map((level, index) => {
          const row = counts.get(level.id);
          const count = row?.count ?? 0;
          const width = Math.max(count > 0 ? 6 : 0, (count / max) * 100);
          const Icon = level.Icon;
          return (
            <li
              key={level.id}
              className="border border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] p-3"
              data-readings-bar={level.id}
              data-three-readings-type={level.id}
              data-bloom-level={level.id}
            >
              <div className="flex items-start gap-3">
                <span
                  className="flex size-10 shrink-0 items-center justify-center border border-[var(--kr-border-strong)] bg-[var(--kr-surface)] text-[var(--kr-ink)]"
                  aria-hidden
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--kr-ink)]">{row?.label ?? taxonomyTypeLabel(level.id, "bloom")}</p>
                    <p className="font-mono text-xs text-[var(--kr-ink-secondary)]">{shareLabel(count, total)}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--kr-ink-muted)]">
                    Level {index + 1} of 6. {level.blurb}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--kr-ink-secondary)]">{peopleLine(count)}</p>
                  <div className={`${TRACK} mt-2`} aria-hidden>
                    <div className={FILL} style={{ width: `${width}%` }} />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {family.uncertainCount > 0 ? (
        <p className="mt-3 text-xs text-[var(--kr-ink-muted)]">Inconclusive · {family.uncertainCount}</p>
      ) : null}
    </div>
  );
}

export function AiUseGroupCards({ families }: { families: readonly ClassFamilySummary[] }) {
  const byId = new Map(families.map((row) => [row.id, row]));
  return (
    <div className="grid gap-4 lg:grid-cols-3" data-ai-use-groups="">
      {AI_USE_GROUPS.map((group) => {
        const family = byId.get(group.id) ?? {
          id: group.id,
          label: taxonomyTypeLabel(group.id, group.id),
          types: [],
          storedCount: 0,
          uncertainCount: 0,
        };
        const Icon = group.Icon;
        const rows = orderedFamilyTypeCounts(family);
        return (
          <section
            key={group.id}
            className="border border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] p-4"
            data-ai-use-group={group.id}
            data-three-readings-family={family.id}
            data-readings-family-chart={family.id}
          >
            <div className="flex items-start gap-3">
              <span
                className="flex size-10 shrink-0 items-center justify-center border border-[var(--kr-border-strong)] bg-[var(--kr-surface)] text-[var(--kr-ink)]"
                aria-hidden
              >
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-[var(--kr-ink)]">{family.label}</h3>
                <p className="mt-0.5 text-xs text-[var(--kr-ink-secondary)]">{group.subtitle}</p>
                <p className="mt-1 text-xs text-[var(--kr-ink-muted)]">
                  {family.storedCount === 0 ? "Not yet" : peopleLine(family.storedCount)}
                </p>
              </div>
            </div>
            {family.storedCount === 0 && family.types.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--kr-ink-secondary)]">Not yet</p>
            ) : (
              <CountBars
                rows={rows.map((row) => ({
                  id: row.id,
                  label: row.label,
                  count: row.count,
                }))}
                total={family.storedCount}
              />
            )}
            {family.uncertainCount > 0 ? (
              <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">Inconclusive · {family.uncertainCount}</p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

export function DistanceHistogram({
  values,
}: {
  values: readonly (number | null | undefined)[];
}) {
  const bins = countDistanceBands(values);
  const stored = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (!bins.length) {
    return (
      <p className="mt-3 text-sm text-[var(--kr-ink-secondary)]" data-readings-distance-empty="">
        Not yet
      </p>
    );
  }
  const max = Math.max(1, ...bins.map((bin) => bin.count));
  return (
    <div className="mt-4" data-readings-distance-histogram="">
      <p className="text-xs text-[var(--kr-ink-muted)]">
        How many people sit in each band of stored distance to the reference embeddings.
        Lower is closer. {stored.length === 1 ? "1 person" : `${stored.length} people`} with a stored distance.
      </p>
      <div className="mt-4 flex h-44 items-end gap-2" role="img" aria-label="Reference distance distribution">
        {bins.map((bin) => {
          const height = Math.max(bin.count > 0 ? 8 : 2, (bin.count / max) * 100);
          const range = formatDistanceBandRange(bin);
          return (
            <div
              key={bin.id}
              className="flex min-w-0 flex-1 flex-col items-center gap-1"
              data-distance-band={bin.id}
            >
              <span className="font-mono text-[10px] text-[var(--kr-ink)]">{bin.count}</span>
              <div className="flex h-28 w-full items-end bg-[var(--kr-bar-track)]">
                <div
                  className="w-full bg-[var(--kr-bar-fill)]"
                  style={{ height: `${height}%` }}
                  title={`${bin.label} (${range}): ${bin.count}`}
                />
              </div>
              <span className="w-full text-center text-[10px] font-medium leading-tight text-[var(--kr-ink)]">
                {bin.label}
              </span>
              <span className="w-full truncate text-center font-mono text-[9px] text-[var(--kr-ink-muted)]">
                {range}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DistanceMeter({
  value,
  max = 2,
}: {
  value: number | null;
  max?: number;
}) {
  if (value == null || !Number.isFinite(value)) {
    return <p className="mt-3 text-sm text-[var(--kr-ink-secondary)]">Not yet</p>;
  }
  const clamped = Math.min(1, Math.max(0, value / Math.max(max, 0.01)));
  const marker = Math.min(98, Math.max(2, clamped * 100));
  return (
    <div className="mt-3" data-readings-distance-meter="">
      <p className="font-mono text-3xl text-[var(--kr-ink)]">{formatStoredDistance(value)}</p>
      <div className={`${TRACK} mt-3 relative`}>
        <div className={FILL} style={{ width: `${marker}%` }} />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--kr-ink-muted)]">
        <span>Closer</span>
        <span>Farther</span>
      </div>
    </div>
  );
}

export function FamilyTypeTrack({ family }: { family: TaxonomyFamilyView }) {
  const order = TAXONOMY_TYPE_ORDER[family.id];
  const types = order
    ? order.map((id) => ({
        id,
        label: taxonomyTypeLabel(id, family.id),
        active: family.nearest?.id === id && !family.uncertain,
      }))
    : family.types.map((row) => ({
        id: row.id,
        label: row.label,
        active: family.nearest?.id === row.id && !family.uncertain,
      }));
  return (
    <div className="mt-3" data-readings-type-track={family.id}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-[var(--kr-ink)]">{family.label}</span>
        <span className="text-[var(--kr-ink-secondary)]">
          {!family.nearest ? "Not yet" : family.uncertain ? `${family.nearest.label} (Inconclusive)` : family.nearest.label}
        </span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {types.map((row) => (
          <div
            key={row.id}
            className="h-2.5 min-w-0 flex-1"
            style={{
              backgroundColor: row.active ? "var(--kr-bar-fill)" : "var(--kr-bar-track)",
            }}
            title={row.label}
          />
        ))}
      </div>
    </div>
  );
}

export function SkillsModelUnlock({
  reading,
}: {
  reading: SkillsModelReading | ClassSkillsModelSummary | null | undefined;
}) {
  if (!reading) {
    return (
      <p className="mt-3 text-sm text-[var(--kr-ink-secondary)]" data-skills-model-unlock="">
        Unlocked at 3+ sessions (0/3)
      </p>
    );
  }
  if ("status" in reading && reading.status === "ready") return null;
  if ("readyCount" in reading && reading.readyCount > 0 && reading.insufficientCount === 0) {
    return null;
  }
  const copy =
    "status" in reading
      ? skillsModelUnlockCopy(reading)
      : `Unlocked at 3+ sessions for learners with fewer than 3 sessions (${reading.insufficientCount} waiting)`;
  return (
    <p className="mt-3 text-sm text-[var(--kr-ink-secondary)]" data-skills-model-unlock="">
      {copy}
    </p>
  );
}

export function MentalModelMaturityBars({ summary }: { summary: ClassMaturitySummary }) {
  return (
    <div data-mental-model-maturity="">
      <CountBars
        rows={summary.bands.map((row) => ({
          id: row.id,
          label: `${row.label} · ${MENTAL_MODEL_MATURITY_DEFINITIONS[row.id]}`,
          count: row.count,
        }))}
        total={summary.storedCount}
        emptyCopy="Not yet"
      />
    </div>
  );
}

export function RunDistanceSparkline({
  values,
}: {
  values: readonly (number | null)[];
}) {
  const points = values
    .map((value, index) => ({ index, value }))
    .filter((row): row is { index: number; value: number } => row.value != null && Number.isFinite(row.value));
  if (points.length < 2) return null;
  const width = 320;
  const height = 72;
  const pad = 8;
  const max = Math.max(0.01, ...points.map((row) => row.value));
  const step = points.length === 1 ? 0 : (width - pad * 2) / (points.length - 1);
  const coords = points.map((row, i) => {
    const x = pad + i * step;
    const y = pad + (1 - row.value / max) * (height - pad * 2);
    return `${x},${y}`;
  });
  return (
    <div className="mt-4" data-readings-run-sparkline="">
      <p className="text-xs text-[var(--kr-ink-muted)]">Stored distance across runs. Lower is closer to the reference embeddings.</p>
      <svg
        className="mt-2 h-20 w-full max-w-md"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Distance across runs"
      >
        <polyline
          fill="none"
          stroke="var(--kr-bar-fill)"
          strokeWidth="2"
          points={coords.join(" ")}
        />
        {points.map((row, i) => {
          const [x, y] = coords[i]!.split(",").map(Number);
          return <circle key={row.index} cx={x} cy={y} r="3" fill="var(--kr-ink)" />;
        })}
      </svg>
    </div>
  );
}
