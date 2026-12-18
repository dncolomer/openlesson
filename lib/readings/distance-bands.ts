/**
 * Fixed distance bands for group Reference charts.
 * Lower stored distance is closer to the reference path.
 */

export type DistanceBandId =
  | "very-close"
  | "close"
  | "near"
  | "mid-range"
  | "further"
  | "far";

export type DistanceBand = {
  id: DistanceBandId;
  label: string;
  start: number;
  end: number;
};

export const REFERENCE_DISTANCE_BANDS: readonly DistanceBand[] = [
  { id: "very-close", label: "Very close", start: 0, end: 0.25 },
  { id: "close", label: "Close", start: 0.25, end: 0.5 },
  { id: "near", label: "Near", start: 0.5, end: 0.75 },
  { id: "mid-range", label: "Mid-range", start: 0.75, end: 1 },
  { id: "further", label: "Further", start: 1, end: 1.5 },
  { id: "far", label: "Far", start: 1.5, end: Number.POSITIVE_INFINITY },
];

export function formatDistanceBandRange(band: DistanceBand): string {
  if (!Number.isFinite(band.end)) return `${band.start.toFixed(2)}+`;
  return `${band.start.toFixed(2)} to ${band.end.toFixed(2)}`;
}

export function distanceBandForValue(value: number | null | undefined): DistanceBand | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  for (const band of REFERENCE_DISTANCE_BANDS) {
    if (!Number.isFinite(band.end)) {
      if (value >= band.start) return band;
      continue;
    }
    if (value >= band.start && value < band.end) return band;
  }
  return REFERENCE_DISTANCE_BANDS[REFERENCE_DISTANCE_BANDS.length - 1] ?? null;
}

export type DistanceBandCount = DistanceBand & { count: number };

export function countDistanceBands(
  values: readonly (number | null | undefined)[],
): DistanceBandCount[] {
  const scored = values.filter(
    (value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0,
  );
  const rows: DistanceBandCount[] = REFERENCE_DISTANCE_BANDS.map((band) => ({ ...band, count: 0 }));
  if (!scored.length) return [];
  for (const value of scored) {
    const band = distanceBandForValue(value);
    const row = band ? rows.find((item) => item.id === band.id) : null;
    if (row) row.count += 1;
  }
  return rows;
}

export function treeStepsMeaning(steps: number | null | undefined): string {
  if (typeof steps !== "number" || !Number.isFinite(steps)) return "Not yet";
  if (steps <= 1.5) return "Short path";
  if (steps <= 3.5) return "Typical path";
  return "Longer path";
}
