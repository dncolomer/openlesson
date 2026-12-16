import {
  unsysCanvasStyleForTheme,
  type UnsysCanvasStyle,
  type UnsysCanvasTheme,
} from "unsys-canvas/core";
import { HOSTED_DARK_CANVAS, HOSTED_LIGHT_CANVAS } from "@/lib/hosted-appearance";
import {
  invertSessionCanvasColor,
  parseSessionSidebarStyle,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";
import type { IleWorkCanvasChrome } from "@/lib/work-canvas/work-canvas-scene";

/**
 * Excalidraw chrome for a hosted light/dark board.
 * Light mode stores visual ink as-is. Dark mode stores the invert because
 * Excalidraw's dark theme inverts stroke and fill when painting.
 */
export function unsysCanvasInkChrome(
  canvas: { background?: string; stroke?: string; zenMode?: boolean; gridMode?: boolean },
  theme?: UnsysCanvasTheme | null,
): IleWorkCanvasChrome {
  const background = String(canvas.background || "").trim();
  if (theme === "light") {
    return {
      viewBackgroundColor: background || HOSTED_LIGHT_CANVAS.background,
      currentItemStrokeColor: HOSTED_LIGHT_CANVAS.stroke,
      zenModeEnabled: canvas.zenMode !== false,
      gridModeEnabled: false,
    };
  }
  return {
    viewBackgroundColor: invertSessionCanvasColor(background || HOSTED_DARK_CANVAS.background),
    currentItemStrokeColor: invertSessionCanvasColor(HOSTED_DARK_CANVAS.stroke),
    zenModeEnabled: canvas.zenMode !== false,
    gridModeEnabled: false,
  };
}

/**
 * Map org SessionSidebarStyle onto the package `style` prop.
 * The package does not fetch styles; this app is the only glue.
 * Hosted screens pass the cookie appearance as `theme` so the package
 * palettes apply. Grid stays off even if the package default changes.
 */
export function sessionSidebarStyleToUnsysCanvasStyle(
  style: SessionSidebarStyle | null | undefined,
  theme?: UnsysCanvasTheme | null,
): UnsysCanvasStyle {
  const parsed = parseSessionSidebarStyle(style);
  if (theme !== "light" && theme !== "dark") {
    return {
      prompt: parsed.prompt,
      generatedAt: parsed.generatedAt,
      backgroundImage: parsed.backgroundImage,
      tokens: { ...parsed.tokens },
      canvas: { ...parsed.canvas },
    };
  }
  const palette = unsysCanvasStyleForTheme(theme);
  return {
    ...palette,
    prompt: parsed.prompt || palette.prompt,
    generatedAt: parsed.generatedAt ?? palette.generatedAt,
    backgroundImage: parsed.backgroundImage ?? palette.backgroundImage,
    tokens: { ...palette.tokens },
    canvas: { ...palette.canvas, gridMode: false },
    theme,
  };
}
