/**
 * Simulated weekly distances for the public Rookmere demo region only.
 * Seeded, deterministic, not written to any database.
 */

import {
  CLASS_DRIFT_MIDTERM,
  CLASS_DRIFT_WEEK_COUNT,
  type ClassDriftSeries,
  type ClassDriftStudentSeries,
} from "@/lib/demo/class-drift";

/** Mulberry32 seed — Rookmere class-drift demo, not a production identifier. */
const ROOKMERE_CLASS_DRIFT_SEED = 0x524d3132;

const STUDENT_COUNT = 60;
const FIRST_CODE = 101;

/** Hand-authored weekly distances (unsigned) for the named demo students. */
const SPECIAL_DISTANCES: Record<string, number[]> = {
  "S-142": [0.18, 0.19, 0.21, 0.22, 0.22, 0.41, 0.48, 0.54, 0.58, 0.62, 0.66, 0.7],
  "S-117": [0.2, 0.19, 0.21, 0.2, 0.22, 0.23, 0.21, 0.22, 0.42, 0.52, 0.68, 0.8],
  "S-103": [0.21, 0.2, 0.22, 0.21, 0.23, 0.24, 0.25, 0.43, 0.51, 0.58, 0.62, 0.66],
  "S-129": [0.2, 0.21, 0.19, 0.22, 0.45, 0.78, 0.52, 0.26, 0.24, 0.22, 0.21, 0.2],
  "S-155": [0.19, 0.2, 0.21, 0.2, 0.22, 0.23, 0.24, 0.22, 0.21, 0.2, 0.22, 0.5],
};

const BAND_EDGE_LABELS = new Set([
  "S-104",
  "S-105",
  "S-106",
  "S-107",
  "S-108",
  "S-109",
  "S-110",
  "S-111",
]);

const WEEK_BASE = [0.22, 0.22, 0.22, 0.22, 0.22, 0.23, 0.24, 0.23, 0.22, 0.22, 0.22, 0.22];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function studentCode(index: number): string {
  return `S-${FIRST_CODE + index}`;
}

function buildRookmereClassDriftSeries(): ClassDriftSeries {
  const rand = mulberry32(ROOKMERE_CLASS_DRIFT_SEED);
  const students: ClassDriftStudentSeries[] = [];
  for (let i = 0; i < STUDENT_COUNT; i += 1) {
    const label = studentCode(i);
    const special = SPECIAL_DISTANCES[label];
    if (special) {
      students.push({ id: `rookmere-drift-${label}`, label, distances: [...special] });
      continue;
    }
    const distances: number[] = [];
    if (BAND_EDGE_LABELS.has(label)) {
      for (let week = 0; week < CLASS_DRIFT_WEEK_COUNT; week += 1) {
        const bump = (WEEK_BASE[week] ?? 0.22) - 0.22;
        distances.push(Number((0.34 + bump * 3.5).toFixed(4)));
      }
    } else {
      const level = 0.15 + rand() * 0.1;
      for (let week = 0; week < CLASS_DRIFT_WEEK_COUNT; week += 1) {
        const bump = (WEEK_BASE[week] ?? 0.22) - 0.22;
        const noise = (rand() - 0.5) * 0.035;
        distances.push(clamp(level + bump + noise, 0.1, 0.26));
      }
    }
    students.push({ id: `rookmere-drift-${label}`, label, distances });
  }
  return {
    weekCount: CLASS_DRIFT_WEEK_COUNT,
    students,
    midterm: { ...CLASS_DRIFT_MIDTERM },
  };
}

/** Stable simulated series for `/demo/region/rookmere`. */
export const ROOKMERE_CLASS_DRIFT_SERIES = buildRookmereClassDriftSeries();
