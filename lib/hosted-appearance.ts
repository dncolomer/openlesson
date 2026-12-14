/**
 * Hosted screens (canvas, loading, editor, overview, launch) share one
 * appearance: light or dark. The person using the screen chooses.
 * Default follows the system preference. The choice is remembered locally.
 * Organization branding does not set colors.
 */

import {
  DEFAULT_SESSION_CANVAS_STYLE,
  type SessionCanvasStyle,
  type SessionSidebarStyle,
  type SessionSidebarStyleTokens,
} from "@/lib/session-sidebar-style";

export type HostedAppearance = "light" | "dark";

export const HOSTED_APPEARANCE_STORAGE_KEY = "unsys-hosted-appearance";

export const HOSTED_LIGHT_TOKENS: SessionSidebarStyleTokens = {
  background: "#f7f7f8",
  border: "rgba(24,24,27,0.12)",
  text: "#18181b",
  muted: "#71717a",
  panel: "#ffffff",
  accent: "#3f3f46",
  overlay: "rgba(247,247,248,0)",
};

export const HOSTED_DARK_TOKENS: SessionSidebarStyleTokens = {
  background: "#111113",
  border: "rgba(255,255,255,0.10)",
  text: "#e4e4e7",
  muted: "#a1a1aa",
  panel: "#18181b",
  accent: "#d4d4d8",
  overlay: "rgba(17,17,19,0)",
};

export const HOSTED_LIGHT_CANVAS: SessionCanvasStyle = {
  background: "#f4f4f5",
  stroke: "#27272a",
  zenMode: true,
  gridMode: true,
};

export const HOSTED_DARK_CANVAS: SessionCanvasStyle = {
  background: "#18181b",
  stroke: "#e4e4e7",
  zenMode: DEFAULT_SESSION_CANVAS_STYLE.zenMode,
  gridMode: DEFAULT_SESSION_CANVAS_STYLE.gridMode,
};

export function parseHostedAppearance(value: unknown): HostedAppearance | null {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");
  if (raw === "light" || raw === "white" || raw === "day") return "light";
  if (raw === "dark" || raw === "black" || raw === "night") return "dark";
  return null;
}

export function resolveHostedAppearance(input: {
  stored?: unknown;
  prefersDark?: boolean | null;
}): HostedAppearance {
  const stored = parseHostedAppearance(input.stored);
  if (stored) return stored;
  if (input.prefersDark === false) return "light";
  return "dark";
}

export function hostedAppearanceSidebarStyle(
  appearance: HostedAppearance,
): SessionSidebarStyle {
  const light = appearance === "light";
  return {
    prompt: "",
    generatedAt: null,
    backgroundImage: null,
    tokens: { ...(light ? HOSTED_LIGHT_TOKENS : HOSTED_DARK_TOKENS) },
    canvas: { ...(light ? HOSTED_LIGHT_CANVAS : HOSTED_DARK_CANVAS) },
  };
}

export function readStoredHostedAppearance(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(HOSTED_APPEARANCE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeStoredHostedAppearance(appearance: HostedAppearance): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HOSTED_APPEARANCE_STORAGE_KEY, appearance);
  } catch {
    // private mode
  }
}

export function systemPrefersDark(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}
