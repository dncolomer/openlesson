import {
  unsysCanvasStyleForTheme,
  type UnsysCanvasStyle,
  type UnsysCanvasTheme,
} from "unsys-canvas/core";
import {
  parseSessionSidebarStyle,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";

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
