/**
 * Opening board for the public canvas demo. Local scene only.
 */

import {
  boardInstructionNoteElements,
  withIleWorkCanvasGridAppState,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";
import { LMS_DEMO_CATALOG_PROBLEM } from "@/lib/demo/lms-journey";

export function demoWorkOpeningScene(): IleWorkCanvasScene {
  const note = boardInstructionNoteElements({
    text: LMS_DEMO_CATALOG_PROBLEM.challenge,
    x: 80,
    y: 64,
    textWidth: 520,
    label: LMS_DEMO_CATALOG_PROBLEM.name,
    textId: "demo-work-problem-text",
    elementIds: {
      body: "demo-work-problem-body",
      header: "demo-work-problem-header",
      text: "demo-work-problem-text",
      label: "demo-work-problem-label",
      group: "demo-work-problem-grp",
    },
  });
  return {
    elements: note.elements,
    appState: withIleWorkCanvasGridAppState({}, { chrome: { zenModeEnabled: false } }),
    files: {},
  };
}
