import { serializeIleWorkCanvasScene, type IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";

/**
 * Protocol `opening_canvas_scene` → UnsysCanvas `initialScene`.
 * Same serialize path the in-repo board already uses.
 */
export function unsysCanvasInitialScene(
  opening: IleWorkCanvasScene | null | undefined,
): IleWorkCanvasScene | null {
  const parsed = parseFlowOpeningCanvasScene(opening);
  if (!parsed) return null;
  return serializeIleWorkCanvasScene(parsed);
}
