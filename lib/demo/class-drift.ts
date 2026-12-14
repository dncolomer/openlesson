/**
 * Class-drift figure: weekly unsigned distances from the class trajectory,
 * percentile band, and consecutive-week flags. Visual numbers only.
 */

export const CLASS_DRIFT_WEEK_COUNT = 12;
export const CLASS_DRIFT_LOWER_PERCENTILE = 10;
export const CLASS_DRIFT_DEFAULT_UPPER_PERCENTILE = 90;
export const CLASS_DRIFT_DEFAULT_CONSECUTIVE_WEEKS = 2;
export const CLASS_DRIFT_UPPER_PERCENTILE_OPTIONS = [75, 80, 85, 90, 95] as const;
export const CLASS_DRIFT_CONSECUTIVE_WEEK_OPTIONS = [1, 2, 3, 4] as const;
export const CLASS_DRIFT_Y_MAX = 0.85;
export const CLASS_DRIFT_MIDTERM = { from: 6.5, to: 7.5, label: "Midterm" } as const;

export const CLASS_DRIFT_BAND_FILL = "#c5c0e8";
export const CLASS_DRIFT_MEDIAN_STROKE = "#2f5ea8";
export const CLASS_DRIFT_UPPER_STROKE = "#5b7ec2";
export const CLASS_DRIFT_BACKGROUND_STROKE = "#c8c8c8";
export const CLASS_DRIFT_RECOVERED_STROKE = "#2a9d8f";
export const CLASS_DRIFT_FLAG_COLORS = ["#6b3fa0", "#e08a2a", "#d14a2a", "#3d5a80", "#c44569"] as const;

/** Preferred colours for the authored Rookmere drifters (mockup). */
export const CLASS_DRIFT_PREFERRED_FLAG_COLORS: Record<string, string> = {
  "S-142": "#6b3fa0",
  "S-117": "#e08a2a",
  "S-103": "#d14a2a",
};

const WEEK_WORDS = ["zero", "one", "two", "three", "four"] as const;

export type ClassDriftStudentSeries = {
  id: string;
  label: string;
  distances: number[];
};

export type ClassDriftSeries = {
  weekCount: number;
  students: ClassDriftStudentSeries[];
  /** Explicit null hides the midterm band (observed LTI series). */
  midterm?: { from: number; to: number; label: string } | null;
};

export type ClassDriftStudentView = ClassDriftStudentSeries & {
  role: "background" | "flagged" | "recovered";
  color: string;
  flagStartWeek: number | null;
  edgeLabel: string | null;
};

export type ClassDriftView = {
  weekCount: number;
  weeks: number[];
  lowerPercentile: number;
  upperPercentile: number;
  consecutiveWeeks: number;
  yMax: number;
  midterm: { from: number; to: number; label: string } | null;
  band: { lower: number[]; median: number[]; upper: number[] };
  students: ClassDriftStudentView[];
  caption: string;
  bandLegend: string;
};

export function clampClassDriftUpperPercentile(value: unknown): number {
  const n = Math.round(Number(value));
  if (CLASS_DRIFT_UPPER_PERCENTILE_OPTIONS.includes(n as (typeof CLASS_DRIFT_UPPER_PERCENTILE_OPTIONS)[number])) {
    return n;
  }
  return CLASS_DRIFT_DEFAULT_UPPER_PERCENTILE;
}

export function clampClassDriftConsecutiveWeeks(value: unknown): number {
  const n = Math.round(Number(value));
  if (CLASS_DRIFT_CONSECUTIVE_WEEK_OPTIONS.includes(n as (typeof CLASS_DRIFT_CONSECUTIVE_WEEK_OPTIONS)[number])) {
    return n;
  }
  return CLASS_DRIFT_DEFAULT_CONSECUTIVE_WEEKS;
}

/** Linear interpolation quantile (type-7). `p` is 0–100. */
export function classDriftPercentile(values: readonly number[], p: number): number {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const t = ((sorted.length - 1) * Math.min(100, Math.max(0, p))) / 100;
  const lo = Math.floor(t);
  const hi = Math.min(sorted.length - 1, Math.ceil(t));
  const frac = t - lo;
  return (sorted[lo] ?? 0) * (1 - frac) + (sorted[hi] ?? 0) * frac;
}

export function classDriftOrdinal(n: number): string {
  const v = Math.abs(n) % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (Math.abs(n) % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function classDriftWeekWord(n: number): string {
  return WEEK_WORDS[n] ?? String(n);
}

export function classDriftCaption(input: {
  consecutiveWeeks: number;
  upperPercentile: number;
}): string {
  const n = clampClassDriftConsecutiveWeeks(input.consecutiveWeeks);
  const p = clampClassDriftUpperPercentile(input.upperPercentile);
  const weekWord = classDriftWeekWord(n);
  return `Dot marks the week a student first spent ${weekWord} week${n === 1 ? "" : "s"} in a row above the ${classDriftOrdinal(p)} percentile.`;
}

/**
 * First week (1-based) at which a student completed `n` consecutive weeks
 * above the weekly upper percentile. Null if no such run exists.
 */
export function classDriftFirstCompletedRunWeek(
  above: readonly boolean[],
  consecutiveWeeks: number,
): number | null {
  const n = Math.max(1, Math.round(consecutiveWeeks));
  let run = 0;
  for (let i = 0; i < above.length; i += 1) {
    if (above[i]) {
      run += 1;
      if (run >= n) return i + 1;
    } else {
      run = 0;
    }
  }
  return null;
}

export function presentClassDriftView(input: {
  series: ClassDriftSeries;
  upperPercentile?: number;
  consecutiveWeeks?: number;
}): ClassDriftView {
  const upperPercentile = clampClassDriftUpperPercentile(input.upperPercentile);
  const consecutiveWeeks = clampClassDriftConsecutiveWeeks(input.consecutiveWeeks);
  const weekCount = Math.max(
    1,
    Math.round(input.series.weekCount || CLASS_DRIFT_WEEK_COUNT),
  );
  const weeks = Array.from({ length: weekCount }, (_, i) => i + 1);
  const students = input.series.students.filter(
    (row) => Array.isArray(row.distances) && row.distances.length >= weekCount,
  );
  const band = {
    lower: weeks.map((_, weekIndex) =>
      classDriftPercentile(
        students.map((row) => row.distances[weekIndex] ?? 0),
        CLASS_DRIFT_LOWER_PERCENTILE,
      ),
    ),
    median: weeks.map((_, weekIndex) =>
      classDriftPercentile(
        students.map((row) => row.distances[weekIndex] ?? 0),
        50,
      ),
    ),
    upper: weeks.map((_, weekIndex) =>
      classDriftPercentile(
        students.map((row) => row.distances[weekIndex] ?? 0),
        upperPercentile,
      ),
    ),
  };

  const lastIndex = weekCount - 1;
  let flagColorIndex = 0;
  let observedMax = 0;
  for (const row of students) {
    for (let i = 0; i < weekCount; i += 1) {
      const value = row.distances[i] ?? 0;
      if (value > observedMax) observedMax = value;
    }
  }
  const views: ClassDriftStudentView[] = students.map((row) => {
    const above = weeks.map(
      (_, weekIndex) => (row.distances[weekIndex] ?? 0) > (band.upper[weekIndex] ?? 0),
    );
    const flagStartWeek = classDriftFirstCompletedRunWeek(above, consecutiveWeeks);
    const stillAbove = above[lastIndex] === true;
    const peak = row.distances.slice(0, weekCount).reduce((max, value) => Math.max(max, value), 0);
    let role: ClassDriftStudentView["role"] = "background";
    if (flagStartWeek != null && stillAbove) role = "flagged";
    else if (flagStartWeek != null && !stillAbove && peak >= 0.55) role = "recovered";
    const preferred = CLASS_DRIFT_PREFERRED_FLAG_COLORS[row.label];
    const color =
      role === "recovered"
        ? CLASS_DRIFT_RECOVERED_STROKE
        : role === "flagged"
          ? preferred ?? CLASS_DRIFT_FLAG_COLORS[flagColorIndex++ % CLASS_DRIFT_FLAG_COLORS.length]!
          : CLASS_DRIFT_BACKGROUND_STROKE;
    const edgeLabel =
      role === "recovered"
        ? `${row.label} (recovered)`
        : role === "flagged"
          ? row.label
          : null;
    return {
      ...row,
      role,
      color,
      flagStartWeek: role === "flagged" ? flagStartWeek : null,
      edgeLabel,
    };
  });

  const ordered = [
    ...views.filter((row) => row.role === "background"),
    ...views.filter((row) => row.role === "recovered"),
    ...views.filter((row) => row.role === "flagged"),
  ];

  return {
    weekCount,
    weeks,
    lowerPercentile: CLASS_DRIFT_LOWER_PERCENTILE,
    upperPercentile,
    consecutiveWeeks,
    yMax: observedMax > CLASS_DRIFT_Y_MAX ? Math.ceil(observedMax * 10) / 10 : CLASS_DRIFT_Y_MAX,
    midterm: input.series.midterm === undefined ? { ...CLASS_DRIFT_MIDTERM } : input.series.midterm,
    band,
    students: ordered,
    caption: classDriftCaption({ consecutiveWeeks, upperPercentile }),
    bandLegend: `Class band (${classDriftOrdinal(CLASS_DRIFT_LOWER_PERCENTILE)} to ${classDriftOrdinal(upperPercentile)} percentile)`,
  };
}
