/**
 * Hosted screens (canvas, loading, editor, overview, launch) share one
 * appearance: light or dark. The person using the screen chooses.
 * Default follows the system preference. The choice is remembered locally.
 * Organization branding does not set colors.
 */

import {
  DEFAULT_SESSION_CANVAS_STYLE,
  invertSessionCanvasColor,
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
const MAGI_INK_LUMA_MAX = 0.22;
const MAGI_PAPER_LUMA_MIN = 0.86;

function hex6(value: unknown): string {
  const text = String(value ?? "")
    .trim()
    .toLowerCase();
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
 * Excalidraw stays on theme dark (invert). MAGI strokes are stored near-black
 * so they render white. On the hosted light board those must be stored as the
 * invert of the light ink so notes stay readable.
 */
export function adaptHostedLightBoardElement<T extends {
  strokeColor?: string | null;
  backgroundColor?: string | null;
}>(element: T): T {
  const storedStroke = invertSessionCanvasColor(HOSTED_LIGHT_CANVAS.stroke);
  const storedFill = invertSessionCanvasColor("#ffffff");
  const storedNote = invertSessionCanvasColor("#f4f4f5");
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

export function adaptHostedLightBoardScene<T extends {
  elements?: Array<{ strokeColor?: string | null; backgroundColor?: string | null }>;
  appState?: Record<string, unknown> | null;
}>(scene: T): T {
  const storedStroke = invertSessionCanvasColor(HOSTED_LIGHT_CANVAS.stroke);
  const storedBackground = invertSessionCanvasColor(HOSTED_LIGHT_CANVAS.background);
  const elements = Array.isArray(scene.elements)
    ? scene.elements.map((el) => adaptHostedLightBoardElement(el))
    : scene.elements;
  const appState = scene.appState
    ? {
        ...scene.appState,
        viewBackgroundColor: storedBackground,
        currentItemStrokeColor: isMagiStoredInk(hex6(scene.appState.currentItemStrokeColor))
          ? storedStroke
          : scene.appState.currentItemStrokeColor,
      }
    : scene.appState;
  return { ...scene, elements, appState };
}

/** Excalidraw dark-theme grid, after applyDarkModeFilter, on the hosted light board. */
const HOSTED_LIGHT_FILTERED_GRID_STROKES = new Set(["#282828", "#2f2f2f"]);
/** Same 20px pitch as dark. Solid hairline that stays near the light paper. */
export const HOSTED_LIGHT_BOARD_GRID_STROKE = "rgba(24, 24, 27, 0.07)";

function canvasStrokeHex(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase();
  const rgb = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    const hex = [rgb[1], rgb[2], rgb[3]]
      .map((part) => Number(part).toString(16).padStart(2, "0"))
      .join("");
    return `#${hex}`;
  }
  return hex6(raw);
}

export function hostedLightBoardGridStroke(value: unknown): string | null {
  return HOSTED_LIGHT_FILTERED_GRID_STROKES.has(canvasStrokeHex(value))
    ? HOSTED_LIGHT_BOARD_GRID_STROKE
    : null;
}

function canvasIsHostedLightBoard(canvas: HTMLCanvasElement | OffscreenCanvas | undefined): boolean {
  if (!canvas || !("closest" in canvas)) return false;
  const host = canvas.closest("[data-unsys-canvas-host]");
  return Boolean(host?.closest("[data-hosted-appearance='light']"));
}

let hostedLightGridPatched = false;

/** Draw the light board grid as a faint solid line instead of the dark dashed invert. */
export function installHostedLightBoardGridPatch(): void {
  if (typeof window === "undefined" || hostedLightGridPatched) return;
  const proto = CanvasRenderingContext2D.prototype;
  const strokeDesc = Object.getOwnPropertyDescriptor(proto, "strokeStyle");
  if (!strokeDesc?.get || !strokeDesc.set) return;
  hostedLightGridPatched = true;
  const getStroke = strokeDesc.get;
  const setStroke = strokeDesc.set;
  const setDash = proto.setLineDash;
  const gridFlag = new WeakMap<CanvasRenderingContext2D, boolean>();
  proto.setLineDash = function patchedSetLineDash(segments: Iterable<number>) {
    if (gridFlag.get(this)) {
      return setDash.call(this, []);
    }
    return setDash.call(this, Array.from(segments));
  };
  Object.defineProperty(proto, "strokeStyle", {
    configurable: true,
    enumerable: true,
    get() {
      return getStroke.call(this);
    },
    set(value: unknown) {
      const ctx = this as CanvasRenderingContext2D;
      if (canvasIsHostedLightBoard(ctx.canvas)) {
        const faint = hostedLightBoardGridStroke(value);
        gridFlag.set(ctx, Boolean(faint));
        setStroke.call(ctx, faint ?? value);
        if (faint) setDash.call(ctx, []);
        return;
      }
      gridFlag.set(ctx, false);
      setStroke.call(ctx, value);
    },
  });
}

export function hostedLightBoardSceneNeedsAdapt<T extends {
  elements?: Array<{ strokeColor?: string | null; backgroundColor?: string | null }>;
  appState?: Record<string, unknown> | null;
}>(scene: T | null | undefined): boolean {
  if (!scene) return false;
  const adapted = adaptHostedLightBoardScene(scene);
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
