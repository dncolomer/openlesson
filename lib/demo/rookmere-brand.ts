/**
 * University of Rookmere PI-201 catalog overlay. Hosted screens use the
 * generic light/dark appearance; this file only rewrites the public /v/ demo
 * problem copy so the Moodle catalog token matches the course videos.
 */

import { readCustomAestheticUrls } from "@/lib/organization/custom-aesthetic-set";
import { UNCERTAINTY_MODEL_EXAMPLE } from "@/lib/science/uncertainty-model-example";
import {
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

export function isRookmereOrganizationId(value: unknown): boolean {
  return String(value || "").trim().toLowerCase() === ROOKMERE_ORGANIZATION_ID;
}

/** Kept as a no-op: hosted screens use generic light/dark, not org chrome. */
export function applyRookmereLearnerChrome(
  organizationId: string | null | undefined,
  input: {
    style?: SessionSidebarStyle | null;
    urls?: readonly string[] | null;
  } = {},
): { style: SessionSidebarStyle; urls: string[] } {
  void organizationId;
  return {
    style: parseSessionSidebarStyle(input.style),
    urls: readCustomAestheticUrls(input.urls ?? []),
  };
}
