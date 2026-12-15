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

/** Server and boot-script fallback so `<html>` hydrates with the same attributes. */
export const HOSTED_APPEARANCE_DEFAULT: HostedAppearance = "dark";

/**
 * Blocking script. Reads the same cookie the root layout paints, then falls
 * back to dark. It does not read localStorage or matchMedia, which the server
 * cannot see and which used to hydrate `<html>` with extra attributes.
 */
export const HOSTED_APPEARANCE_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(HOSTED_APPEARANCE_STORAGE_KEY)};var v=${JSON.stringify(HOSTED_APPEARANCE_DEFAULT)};try{var m=document.cookie.match(new RegExp("(?:^|; )"+k+"=([^;]*)"));if(m){var c=decodeURIComponent(m[1]);if(c==="light"||c==="dark")v=c;}}catch(e){}var r=document.documentElement;r.setAttribute("data-hosted-appearance",v);r.style.colorScheme=v;}catch(e){}})();`;

export const HOSTED_LIGHT_TOKENS: SessionSidebarStyleTokens = {
  background: "#f7f7f8",
  border: "rgba(24,24,27,0.12)",
  text: "#18181b",
  muted: "#52525b",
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
  zenMode: DEFAULT_SESSION_CANVAS_STYLE.zenMode,
  gridMode: false,
};

export const HOSTED_DARK_CANVAS: SessionCanvasStyle = {
  background: "#18181b",
  stroke: "#e4e4e7",
  zenMode: DEFAULT_SESSION_CANVAS_STYLE.zenMode,
  gridMode: false,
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

export function readHostedAppearanceCookie(cookieHeader: string | null | undefined): HostedAppearance | null {
  const text = String(cookieHeader || "");
  const match = text.match(
    new RegExp(`(?:^|;\\s*)${HOSTED_APPEARANCE_STORAGE_KEY}=([^;]*)`),
  );
  if (!match) return null;
  try {
    return parseHostedAppearance(decodeURIComponent(match[1] || ""));
  } catch {
    return parseHostedAppearance(match[1]);
  }
}

export function readStoredHostedAppearance(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(HOSTED_APPEARANCE_STORAGE_KEY);
    if (stored) return stored;
  } catch {
    // private mode
  }
  return readHostedAppearanceCookie(typeof document === "undefined" ? "" : document.cookie);
}

export function writeStoredHostedAppearance(appearance: HostedAppearance): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HOSTED_APPEARANCE_STORAGE_KEY, appearance);
  } catch {
    // private mode
  }
  try {
    document.cookie = `${HOSTED_APPEARANCE_STORAGE_KEY}=${appearance}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    // cookie blocked
  }
}

export function systemPrefersDark(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyHostedAppearanceToDocument(appearance: HostedAppearance): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-hosted-appearance", appearance);
  document.documentElement.style.colorScheme = appearance;
}

export function readDocumentHostedAppearance(): HostedAppearance | null {
  if (typeof document === "undefined") return null;
  return parseHostedAppearance(document.documentElement.getAttribute("data-hosted-appearance"));
}
