/**
 * University of Rookmere learner chrome. Applied in code for this org's
 * public /v/ flows so the demo matches the Moodle / use-case videos without
 * writing organization aesthetics to the database.
 */

import { readCustomAestheticUrls } from "@/lib/organization/custom-aesthetic-set";
import { UNCERTAINTY_MODEL_EXAMPLE } from "@/lib/science/uncertainty-model-example";
import {
  invertSessionCanvasColor,
  parseSessionSidebarStyle,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";

/** Fictional university used in the Uncertain Systems university demos. */
export const ROOKMERE_ORGANIZATION_ID = "4fc8d067-811a-40f5-a716-5fe06cd7bb9e";

export const ROOKMERE_CREST_PATH = "/branding/rookmere/rookmere-crest.svg";
export const ROOKMERE_LOGO_PATH = "/branding/rookmere/rookmere-logo.svg";
export const ROOKMERE_SETUP_STILL_PATH = "/branding/rookmere/rookmere-setup-panel.svg";

export const ROOKMERE_UNIVERSITY_NAME = "University of Rookmere";
export const ROOKMERE_COURSE_CODE = "PI-201";
export const ROOKMERE_COURSE_TITLE = "Probabilistic Inference";
export const ROOKMERE_COURSE_CARD = `${ROOKMERE_UNIVERSITY_NAME} · ${ROOKMERE_COURSE_CODE} / ${ROOKMERE_COURSE_TITLE}`;
export const ROOKMERE_STYLE_PROMPT = "University of Rookmere";

/**
 * Public /v/ launches that belong to this org. Every flow with
 * ROOKMERE_ORGANIZATION_ID is themed; this list is the known demo catalog.
 * The catalog token URL is unchanged; problem copy is overlaid in the public API.
 */
export const ROOKMERE_PI201_DEMO_TOKEN = "1f1a15693ad41005bf5bb2b2b3d640e6";

export const ROOKMERE_PI201_QUESTION_ID = "rookmere-pi201-p-sick-given-positive";
export const ROOKMERE_PI201_PROBLEM_TITLE = UNCERTAINTY_MODEL_EXAMPLE.problemTitle;
export const ROOKMERE_PI201_PROBLEM = UNCERTAINTY_MODEL_EXAMPLE.problem;
export const ROOKMERE_PI201_FLOW_NAME = `${ROOKMERE_COURSE_CODE} · ${UNCERTAINTY_MODEL_EXAMPLE.title}`;

export const ROOKMERE_PUBLIC_FLOW_DEMOS = [
  {
    token: ROOKMERE_PI201_DEMO_TOKEN,
    name: ROOKMERE_PI201_FLOW_NAME,
    path: `/v/${ROOKMERE_PI201_DEMO_TOKEN}`,
  },
] as const;

/** Light-mode board: off-white grey, clearly not #fff / #fbfaf7. */
export const ROOKMERE_CANVAS_BACKGROUND = "#e4e1db";
export const ROOKMERE_CANVAS_STROKE = "#1a2433";

const DARK_BOARD_STORED_STROKES = new Set([
  "#1e1e1e",
  "#000000",
  "#0a0c10",
  "#0a0a0a",
  "#171717",
  "#212121",
  "#191919",
  "#2c2c2c",
]);
const DARK_BOARD_STORED_FILLS = new Set([
  "#f4f4f5",
  "#ffffff",
  "#f5f5f5",
  "#eeeeee",
  "#fafafa",
  "#f8f8f8",
  "#f4f4f4",
  "#e4e4e7",
  "#f8fafc",
]);
/** Near-black stored MAGI ink (renders white under Excalidraw invert). */
const MAGI_INK_LUMA_MAX = 0.22;
/** Near-white stored MAGI paper (renders as a dark card under invert). */
const MAGI_PAPER_LUMA_MIN = 0.86;

export const ROOKMERE_SESSION_SIDEBAR_STYLE: SessionSidebarStyle = {
  prompt: ROOKMERE_STYLE_PROMPT,
  generatedAt: null,
  backgroundImage: ROOKMERE_SETUP_STILL_PATH,
  tokens: {
    background: "#f6f7f9",
    border: "rgba(196,165,116,0.55)",
    text: "#1a2433",
    muted: "#7a6a55",
    panel: "#ffffff",
    accent: "#0f766e",
    overlay: "rgba(243,239,230,0.08)",
  },
  canvas: {
    background: ROOKMERE_CANVAS_BACKGROUND,
    stroke: ROOKMERE_CANVAS_STROKE,
    zenMode: true,
    gridMode: true,
  },
};

export function isRookmerePi201DemoToken(value: unknown): boolean {
  return String(value || "").trim().toLowerCase() === ROOKMERE_PI201_DEMO_TOKEN;
}

type RookmereDemoProblemPayload = {
  name?: string;
  topic?: string;
  questionCount?: number;
  emptyPool?: boolean;
  exactProblemOnCanvas?: boolean;
  openingCanvasScene?: unknown;
  question?: {
    id: string;
    title: string;
    openingQuestion: string;
  } | null;
  topics?: Array<{
    id: string;
    title: string;
    subtitle: string;
    openingQuestion: string;
  }>;
};

/** Code-only overlay: same public token, Bayesian PI-201 copy, no database write. */
export function applyRookmereDemoProblem<T extends RookmereDemoProblemPayload>(
  token: string,
  payload: T,
): T {
  if (!isRookmerePi201DemoToken(token)) return payload;
  const opening = ROOKMERE_PI201_PROBLEM;
  const question = {
    id: ROOKMERE_PI201_QUESTION_ID,
    title: ROOKMERE_PI201_PROBLEM_TITLE,
    openingQuestion: opening,
  };
  return {
    ...payload,
    name: ROOKMERE_PI201_FLOW_NAME,
    topic: opening,
    questionCount: 1,
    emptyPool: false,
    exactProblemOnCanvas: true,
    openingCanvasScene: null,
    question,
    topics: [
      {
        id: ROOKMERE_PI201_QUESTION_ID,
        title: ROOKMERE_PI201_PROBLEM_TITLE,
        subtitle: "Starting prompt",
        openingQuestion: opening,
      },
    ],
  };
}

function hex6(value: unknown): string {
  const text = String(value || "").trim().toLowerCase();
  if (text === "black") return "#000000";
  if (text === "white") return "#ffffff";
  return text;
}

function isTransparentPaint(value: string): boolean {
  return !value || value === "transparent" || value === "none";
}

function relativeLuma(hex: string): number | null {
  const match = hex.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (!match) return null;
  let digits = match[1];
  if (digits.length === 3) {
    digits = digits
      .split("")
      .map((ch) => `${ch}${ch}`)
      .join("");
  }
  const n = Number.parseInt(digits, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function isMagiStoredInk(color: string): boolean {
  if (isTransparentPaint(color)) return false;
  if (DARK_BOARD_STORED_STROKES.has(color)) return true;
  const luma = relativeLuma(color);
  return luma != null && luma <= MAGI_INK_LUMA_MAX;
}

function isMagiStoredPaper(color: string): boolean {
  if (isTransparentPaint(color)) return false;
  if (DARK_BOARD_STORED_FILLS.has(color)) return true;
  const luma = relativeLuma(color);
  return luma != null && luma >= MAGI_PAPER_LUMA_MIN;
}

/**
 * Excalidraw stays on `theme: dark` (invert). Default MAGI strokes are stored
 * near-black so they render white. On the Rookmere cream board those must be
 * stored as the invert of navy so ink and notes stay readable.
 */
export function adaptRookmereLightBoardElement<T extends {
  strokeColor?: string | null;
  backgroundColor?: string | null;
}>(element: T): T {
  const storedStroke = invertSessionCanvasColor(ROOKMERE_CANVAS_STROKE);
  const storedFill = invertSessionCanvasColor("#ffffff");
  const storedNote = invertSessionCanvasColor("#f3efe6");
  const stroke = hex6(element.strokeColor);
  const fill = hex6(element.backgroundColor);
  let next = element;
  if (isMagiStoredInk(stroke) && stroke !== storedStroke) {
    next = { ...next, strokeColor: storedStroke };
  }
  if (isMagiStoredPaper(fill)) {
    next = {
      ...next,
      backgroundColor: fill === "#ffffff" || fill === "white" ? storedFill : storedNote,
    };
  }
  return next;
}

export function adaptRookmereLightBoardScene<T extends {
  elements?: Array<{ strokeColor?: string | null; backgroundColor?: string | null }>;
  appState?: Record<string, unknown> | null;
}>(scene: T, options?: { gridSize?: number }): T {
  const storedStroke = invertSessionCanvasColor(ROOKMERE_CANVAS_STROKE);
  const storedBackground = invertSessionCanvasColor(ROOKMERE_CANVAS_BACKGROUND);
  const elements = Array.isArray(scene.elements)
    ? scene.elements.map((el) => adaptRookmereLightBoardElement(el))
    : scene.elements;
  const appState = scene.appState
    ? {
        ...scene.appState,
        viewBackgroundColor: storedBackground,
        currentItemStrokeColor: isMagiStoredInk(hex6(scene.appState.currentItemStrokeColor))
          ? storedStroke
          : scene.appState.currentItemStrokeColor,
        ...(options?.gridSize != null ? { gridSize: options.gridSize } : {}),
      }
    : scene.appState;
  return { ...scene, elements, appState };
}

/** True when MAGI dark-board paints are still stored on the scene. */
export function rookmereLightBoardSceneNeedsAdapt<T extends {
  elements?: Array<{ strokeColor?: string | null; backgroundColor?: string | null }>;
  appState?: Record<string, unknown> | null;
}>(scene: T | null | undefined): boolean {
  if (!scene) return false;
  const adapted = adaptRookmereLightBoardScene(scene);
  const before = scene.elements ?? [];
  const after = adapted.elements ?? [];
  if (before.length !== after.length) return true;
  for (let i = 0; i < before.length; i += 1) {
    const prev = before[i];
    const next = after[i];
    if (!prev || !next) continue;
    if (hex6(prev.strokeColor) !== hex6(next.strokeColor)) return true;
    if (hex6(prev.backgroundColor) !== hex6(next.backgroundColor)) return true;
  }
  const prevApp = scene.appState;
  const nextApp = adapted.appState;
  if (!prevApp || !nextApp) return false;
  return (
    hex6(prevApp.viewBackgroundColor) !== hex6(nextApp.viewBackgroundColor) ||
    hex6(prevApp.currentItemStrokeColor) !== hex6(nextApp.currentItemStrokeColor)
  );
}

export function isRookmereOrganizationId(value: unknown): boolean {
  return String(value || "").trim().toLowerCase() === ROOKMERE_ORGANIZATION_ID;
}

export function isRookmereSessionSidebarStyle(
  style: SessionSidebarStyle | null | undefined,
): boolean {
  const parsed = parseSessionSidebarStyle(style);
  if (parsed.prompt === ROOKMERE_STYLE_PROMPT) return true;
  const still = String(parsed.backgroundImage || "").trim();
  return still.startsWith("/branding/rookmere/");
}

export function applyRookmereLearnerChrome(
  organizationId: string | null | undefined,
  input: {
    style?: SessionSidebarStyle | null;
    urls?: readonly string[] | null;
  } = {},
): { style: SessionSidebarStyle; urls: string[] } {
  const urls = readCustomAestheticUrls(input.urls ?? []);
  const style = parseSessionSidebarStyle(input.style);
  if (!isRookmereOrganizationId(organizationId)) {
    return { style, urls };
  }
  return {
    style: { ...ROOKMERE_SESSION_SIDEBAR_STYLE },
    urls: [
      ROOKMERE_SETUP_STILL_PATH,
      ROOKMERE_LOGO_PATH,
      ...urls.filter((url) => !url.startsWith("/branding/rookmere/")),
    ],
  };
}
