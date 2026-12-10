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

export const ROOKMERE_CANVAS_BACKGROUND = "#fbfaf7";
export const ROOKMERE_CANVAS_STROKE = "#1a2433";

const DARK_BOARD_STORED_STROKES = new Set([
  "#1e1e1e",
  "#000000",
  "#0a0c10",
  "#0a0a0a",
  "#171717",
]);
const DARK_BOARD_STORED_FILLS = new Set(["#f4f4f5", "#ffffff", "#f5f5f5", "#eeeeee"]);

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
  return String(value || "").trim().toLowerCase();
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
  if (DARK_BOARD_STORED_STROKES.has(stroke)) {
    next = { ...next, strokeColor: storedStroke };
  }
  if (fill === "#f4f4f5") {
    next = { ...next, backgroundColor: storedNote };
  } else if (DARK_BOARD_STORED_FILLS.has(fill)) {
    next = { ...next, backgroundColor: storedFill };
  }
  return next;
}

export function adaptRookmereLightBoardScene<T extends {
  elements?: Array<{ strokeColor?: string | null; backgroundColor?: string | null }>;
  appState?: Record<string, unknown> | null;
}>(scene: T): T {
  const storedStroke = invertSessionCanvasColor(ROOKMERE_CANVAS_STROKE);
  const storedBackground = invertSessionCanvasColor(ROOKMERE_CANVAS_BACKGROUND);
  const elements = Array.isArray(scene.elements)
    ? scene.elements.map((el) => adaptRookmereLightBoardElement(el))
    : scene.elements;
  const appState = scene.appState
    ? {
        ...scene.appState,
        viewBackgroundColor: storedBackground,
        currentItemStrokeColor: storedStroke,
        gridColor:
          scene.appState.gridColor && typeof scene.appState.gridColor === "object"
            ? scene.appState.gridColor
            : { Bold: invertSessionCanvasColor("#d9d4c8"), Regular: invertSessionCanvasColor("#ebe6dc") },
      }
    : scene.appState;
  return { ...scene, elements, appState };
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
