/**
 * Theme resolution and scientific colour palettes for the public
 * `/demo/region/[slug]` standalone interface (light & black modes).
 */

export type RegionDemoTheme = "light" | "dark";

export const REGION_DEMO_THEME_STORAGE_KEY = "unsys-region-demo-theme";

export function parseRegionDemoTheme(value: unknown): RegionDemoTheme | null {
  const raw = String(value || "")
    .trim()
    .toLowerCase();
  if (raw === "light") return "light";
  if (raw === "dark" || raw === "black") return "dark";
  return null;
}

export function resolveInitialRegionDemoTheme(input: {
  urlTheme?: unknown;
  storedTheme?: unknown;
  prefersDark?: boolean | null;
}): RegionDemoTheme {
  const fromUrl = parseRegionDemoTheme(input.urlTheme);
  if (fromUrl) return fromUrl;
  const fromStorage = parseRegionDemoTheme(input.storedTheme);
  if (fromStorage) return fromStorage;
  if (input.prefersDark === false) return "light";
  return "dark";
}

export function toggleRegionDemoTheme(current: RegionDemoTheme): RegionDemoTheme {
  return current === "light" ? "dark" : "light";
}

export type RegionFigurePalette = {
  diskFill: string;
  rimStroke: string;
  gridRingStroke: string;
  gridSpokeStroke: string;
  clusterColors: readonly [string, string, string];
  clusterBadgeColors: readonly [string, string, string];
  aiUseColors: readonly string[];
  aiUseBadgeColors: readonly string[];
  pointSimulated: string;
  pointCohort: string;
  pointAnalysis: string;
  pointAiUse: string;
  pointFar: string;
  contourFillBase: number;
  contourFillStep: number;
  contourStrokeBase: number;
  contourStrokeStep: number;
  sectionFillOpacity: number;
  sectionStrokeOpacity: number;
  rayStroke: string;
  pathStroke: string;
  labelPillFill: string;
  labelPillStroke: string;
  labelPillText: string;
  stepText: string;
  rosterText: string;
  badgeFill: string;
  focusStroke: string;
  focusHalo: string;
  hoverStroke: string;
  aiUseThresholdStroke: string;
  aiUseScaleText: string;
};

const LIGHT_FIGURE_PALETTE: RegionFigurePalette = {
  diskFill: "#fbfcfe",
  rimStroke: "#b6c2d1",
  gridRingStroke: "#dde4ee",
  gridSpokeStroke: "#e4eaf2",
  clusterColors: ["#78a9db", "#3e78b2", "#1e4b7a"],
  clusterBadgeColors: ["#25578a", "#1c4a78", "#15365a"],
  aiUseColors: ["#2f6ea8", "#a86c28", "#3f7d58", "#7c4d8a", "#b8543a", "#2b7a78"],
  aiUseBadgeColors: ["#1f5282", "#875318", "#2a5e40", "#5f356c", "#963c24", "#1b5d5b"],
  pointSimulated: "#2b6aa3",
  pointCohort: "#1a2433",
  pointAnalysis: "#b07326",
  pointAiUse: "#b84a32",
  pointFar: "rgba(26, 36, 51, 0.28)",
  contourFillBase: 0.08,
  contourFillStep: 0.08,
  contourStrokeBase: 0.62,
  contourStrokeStep: 0.12,
  sectionFillOpacity: 0.13,
  sectionStrokeOpacity: 0.45,
  rayStroke: "rgba(26, 36, 51, 0.48)",
  pathStroke: "#1a2433",
  labelPillFill: "#ffffff",
  labelPillStroke: "#bcc7d6",
  labelPillText: "#141c28",
  stepText: "#141c28",
  rosterText: "#1a2433",
  badgeFill: "#ffffff",
  focusStroke: "#1a2433",
  focusHalo: "rgba(255, 255, 255, 0.9)",
  hoverStroke: "#1a2433",
  aiUseThresholdStroke: "rgba(26, 36, 51, 0.55)",
  aiUseScaleText: "#475569",
};

const DARK_FIGURE_PALETTE: RegionFigurePalette = {
  diskFill: "#05070a",
  rimStroke: "rgba(226, 232, 240, 0.34)",
  gridRingStroke: "rgba(226, 232, 240, 0.11)",
  gridSpokeStroke: "rgba(226, 232, 240, 0.09)",
  clusterColors: ["#a8cef2", "#67a3dc", "#3c72b5"],
  clusterBadgeColors: ["#c2def8", "#8ec0ed", "#6ca0dc"],
  aiUseColors: ["#6ea8de", "#d9a462", "#7eb88c", "#c093cb", "#de856a", "#6bb6b3"],
  aiUseBadgeColors: ["#92c1ec", "#e6bc82", "#9bd0a7", "#d3b0dc", "#eba18b", "#8ecdc9"],
  pointSimulated: "#84b5e4",
  pointCohort: "#eef2f7",
  pointAnalysis: "#d4ac6a",
  pointAiUse: "#de8268",
  pointFar: "rgba(226, 232, 240, 0.34)",
  contourFillBase: 0.07,
  contourFillStep: 0.09,
  contourStrokeBase: 0.58,
  contourStrokeStep: 0.1,
  sectionFillOpacity: 0.15,
  sectionStrokeOpacity: 0.52,
  rayStroke: "rgba(238, 241, 246, 0.55)",
  pathStroke: "#e6c88c",
  labelPillFill: "#0b0e14",
  labelPillStroke: "rgba(226, 232, 240, 0.28)",
  labelPillText: "#eef1f6",
  stepText: "#eef1f6",
  rosterText: "rgba(238, 241, 246, 0.92)",
  badgeFill: "#0b0e14",
  focusStroke: "#ffffff",
  focusHalo: "rgba(5, 7, 10, 0.85)",
  hoverStroke: "#eef1f6",
  aiUseThresholdStroke: "rgba(226, 232, 240, 0.58)",
  aiUseScaleText: "rgba(226, 232, 240, 0.72)",
};

export function regionFigurePalette(theme: RegionDemoTheme): RegionFigurePalette {
  return theme === "light" ? LIGHT_FIGURE_PALETTE : DARK_FIGURE_PALETTE;
}

export type ClassDriftPalette = {
  background: string;
  midtermFill: string;
  midtermOpacity: number;
  midtermText: string;
  gridStroke: string;
  axisLineStroke: string;
  tickText: string;
  axisLabelText: string;
  bandFill: string;
  bandOpacity: number;
  medianStroke: string;
  upperStroke: string;
  backgroundStudentStroke: string;
  backgroundStudentOpacity: number;
  recoveredStroke: string;
  flagColorsByLabel: Record<string, string>;
  flagFallbackColors: readonly string[];
  flagDotStroke: string;
  legendFill: string;
  legendStroke: string;
  legendText: string;
};

const LIGHT_CLASS_DRIFT_PALETTE: ClassDriftPalette = {
  background: "#ffffff",
  midtermFill: "#edf1f6",
  midtermOpacity: 0.9,
  midtermText: "#475569",
  gridStroke: "#e5eaf1",
  axisLineStroke: "#cbd5e1",
  tickText: "#475569",
  axisLabelText: "#1a2433",
  bandFill: "#92b2de",
  bandOpacity: 0.3,
  medianStroke: "#1d4f91",
  upperStroke: "#4b79ba",
  backgroundStudentStroke: "#cdd5df",
  backgroundStudentOpacity: 0.68,
  recoveredStroke: "#158074",
  flagColorsByLabel: {
    "S-142": "#6b3fa0",
    "S-117": "#c46d14",
    "S-103": "#c43b24",
  },
  flagFallbackColors: ["#6b3fa0", "#c46d14", "#c43b24", "#2b5c94", "#a8385d"],
  flagDotStroke: "#ffffff",
  legendFill: "rgba(255, 255, 255, 0.92)",
  legendStroke: "#d6dde6",
  legendText: "#1a2433",
};

const DARK_CLASS_DRIFT_PALETTE: ClassDriftPalette = {
  background: "#05070a",
  midtermFill: "rgba(148, 163, 184, 0.11)",
  midtermOpacity: 1,
  midtermText: "#9aa6b8",
  gridStroke: "rgba(226, 232, 240, 0.1)",
  axisLineStroke: "rgba(226, 232, 240, 0.2)",
  tickText: "#9aa6b8",
  axisLabelText: "#dce3ed",
  bandFill: "#5a8bd4",
  bandOpacity: 0.22,
  medianStroke: "#7eb4ff",
  upperStroke: "#5b8cd6",
  backgroundStudentStroke: "rgba(148, 163, 184, 0.24)",
  backgroundStudentOpacity: 0.85,
  recoveredStroke: "#46c7b4",
  flagColorsByLabel: {
    "S-142": "#b78cf7",
    "S-117": "#f2aa4c",
    "S-103": "#f26d54",
  },
  flagFallbackColors: ["#b78cf7", "#f2aa4c", "#f26d54", "#74aee3", "#e87ca0"],
  flagDotStroke: "#05070a",
  legendFill: "rgba(11, 14, 20, 0.92)",
  legendStroke: "rgba(226, 232, 240, 0.16)",
  legendText: "#dce3ed",
};

export function classDriftPalette(theme: RegionDemoTheme): ClassDriftPalette {
  return theme === "light" ? LIGHT_CLASS_DRIFT_PALETTE : DARK_CLASS_DRIFT_PALETTE;
}
