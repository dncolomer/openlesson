/**
 * University of Rookmere learner chrome. Applied in code for this org's
 * public /v/ flows so the demo matches the Moodle / use-case videos without
 * writing organization aesthetics to the database.
 */

import { readCustomAestheticUrls } from "@/lib/organization/custom-aesthetic-set";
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
 */
export const ROOKMERE_PUBLIC_FLOW_DEMOS = [
  {
    token: "1f1a15693ad41005bf5bb2b2b3d640e6",
    name: "Demo · Birthday coincidences",
    path: "/v/1f1a15693ad41005bf5bb2b2b3d640e6",
  },
] as const;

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
    background: "#0a0c10",
    stroke: "#e8eaee",
    zenMode: true,
    gridMode: true,
  },
};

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
