"use client";

import {
  formatStoredDistance,
  orderedFamilyTypeCounts,
  TAXONOMY_TYPE_ORDER,
  taxonomyTypeLabel,
  type ClassFamilySummary,
  type TaxonomyFamilyView,
} from "@/lib/readings/three-readings";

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

function binLabel(bin: DistanceBin): string {
  return `${bin.start.toFixed(2)} to ${bin.end.toFixed(2)}`;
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
        <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">Uncertain · {family.uncertainCount}</p>
      ) : null}
    </div>
  );
}

export function DistanceHistogram({
  values,
}: {
  values: readonly (number | null | undefined)[];
}) {
  const bins = distanceDistributionBins(values);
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
      <div className="mt-4 flex h-36 items-end gap-1.5" role="img" aria-label="Reference distance distribution">
        {bins.map((bin) => {
          const height = Math.max(bin.count > 0 ? 8 : 2, (bin.count / max) * 100);
          return (
            <div key={`${bin.start}-${bin.end}`} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <span className="font-mono text-[10px] text-[var(--kr-ink)]">{bin.count}</span>
              <div className="flex h-28 w-full items-end bg-[var(--kr-bar-track)]">
                <div
                  className="w-full bg-[var(--kr-bar-fill)]"
                  style={{ height: `${height}%` }}
                  title={`${binLabel(bin)}: ${bin.count}`}
                />
              </div>
              <span className="w-full truncate text-center font-mono text-[9px] text-[var(--kr-ink-muted)]">
                {bin.start.toFixed(2)}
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
        label: taxonomyTypeLabel(id),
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
          {!family.nearest ? "Not yet" : family.uncertain ? `${family.nearest.label} (uncertain)` : family.nearest.label}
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
