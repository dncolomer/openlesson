import type { UnsysCanvasHostCommand, UnsysCanvasScene } from "unsys-canvas/core";
import { sessionHarnessExploreLine, sessionHarnessHereLine } from "@/lib/session-harness";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import {
  appendIleWorkCanvasFocusNote,
  ileWorkCanvasPlacedHarnessNext,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";
import { ILE_WORK_CANVAS_COMMANDS } from "@/lib/work-canvas/work-canvas-commands";

function asAppScene(scene: UnsysCanvasScene): IleWorkCanvasScene {
  return scene as unknown as IleWorkCanvasScene;
}

/** Learn-only Focus / Next, registered on the package as host commands. */
export function unsysCanvasLearnOnlyHostCommands(input: {
  model: () => SessionBranchModel | null;
  applyScene: (scene: IleWorkCanvasScene) => void;
}): UnsysCanvasHostCommand[] {
  const catalog = ILE_WORK_CANVAS_COMMANDS.filter((command) => command.learnOnly);
  return catalog.map((command) => ({
    id: command.id,
    label: command.label,
    tooltip: command.tooltip,
    shortcut: command.shortcut,
    needsSelection: command.needsSelection,
    replacesSelection: command.replacesSelection,
    run: ({ scene }) => {
      const current = asAppScene(scene);
      const model = input.model();
      if (command.id === "focus") {
        const placed = appendIleWorkCanvasFocusNote(
          current,
          sessionHarnessHereLine(model),
          "focus",
        );
        if (placed.appended.length) input.applyScene(placed.scene);
        return;
      }
      if (command.id === "next") {
        const placedNext = ileWorkCanvasPlacedHarnessNext(current);
        const explore = sessionHarnessExploreLine({
          model,
          placedIds: placedNext.ids,
          placedTexts: placedNext.texts,
        });
        if (explore.sameAsHere) return;
        const placed = appendIleWorkCanvasFocusNote(
          current,
          explore.text,
          "next",
          explore.toId,
        );
        if (placed.appended.length) input.applyScene(placed.scene);
      }
    },
  }));
}
