import {
  parseSessionSidebarStyle,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";
import type { UnsysCanvasStyle } from "unsys-canvas/core";

/**
 * Map org SessionSidebarStyle onto the package `style` prop.
 * The package does not fetch styles; this app is the only glue.
 */
export function sessionSidebarStyleToUnsysCanvasStyle(
  style: SessionSidebarStyle | null | undefined,
): UnsysCanvasStyle {
  const parsed = parseSessionSidebarStyle(style);
  return {
    prompt: parsed.prompt,
    generatedAt: parsed.generatedAt,
    backgroundImage: parsed.backgroundImage,
    tokens: { ...parsed.tokens },
    canvas: { ...parsed.canvas },
  };
}
