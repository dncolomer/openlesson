import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SessionGuidePanel } from "@/components/session-view/session-guide-panel";
import { SessionHarnessPanel } from "@/components/session-view/session-harness-panel";
import { SessionCommandCheatsheet } from "@/components/session-view/session-command-cheatsheet";
import {
  ILE_WORK_CANVAS_COMMANDS,
  ILE_WORK_CANVAS_SHORTCUT_MOD_HINT,
  ileCanvasCommandDraft,
  ileWorkCanvasCommandShortcutAppleLabel,
  ileWorkCanvasCommandShortcutAltLabel,
  ileWorkCanvasCommandShortcutKeyFromEvent,
} from "@/lib/work-canvas/work-canvas-commands";
import { SESSION_BRIEFING_INTRO, SESSION_INSTRUCTIONS } from "@/lib/session-instructions";
import {
  LEARN_HIDDEN_STATES_BUTTON_LABEL,
  sessionHarnessExploreLine,
  sessionHarnessFocusLine,
  sessionHarnessHereLine,
  sessionHarnessNextLine,
  SESSION_HARNESS_FALLBACK,
} from "@/lib/session-harness";
import type { SessionBranchModel } from "@/lib/session-branch-model";

const ROOT = join(__dirname, "../..");

describe("session guide panel", () => {
  it("lists the canvas commands and keeps each mode's instructions off the action names", () => {
    const html = renderToStaticMarkup(createElement(SessionGuidePanel, { guide: "calibrate" }));
    expect(html).toContain('data-session-guide="calibrate"');
    expect(html).not.toContain('data-session-guide-tab="commands"');
    expect(html).not.toContain("data-session-commands");
    expect(html).toContain('data-session-guide-tab="help"');
    expect(html).not.toContain('data-session-guide-tab="harness"');
    expect(html).toContain("data-session-instructions");
    expect(html).toContain(">help<");
    expect(html).not.toContain(">harness<");
    expect(html).not.toContain(">instructions<");
    expect(html).toContain("grid-cols-1");
    expect(html).not.toContain("grid-cols-2");
    expect(html).not.toContain("grid-cols-3");
    expect(html).not.toContain("The board is still opening.");
    expect(html).not.toContain("data-ile-canvas-dictate");
    expect(html).not.toContain("data-ile-canvas-pointer");
    expect(html).not.toContain('data-session-command="developer-mode"');
    expect(html).not.toContain("data-ile-craft-insight");
    for (const command of ILE_WORK_CANVAS_COMMANDS) {
      expect(html).not.toContain(`data-session-command="${command.id}"`);
    }
    expect(html).not.toMatch(/\b(Close|Keep|Discard|Insight)\b/);

    const learn = renderToStaticMarkup(createElement(SessionGuidePanel, { guide: "learn" }));
    expect(learn).toContain('data-session-guide-tab="commands"');
    expect(learn).toContain('data-session-guide-tab="help"');
    expect(learn).toContain("data-session-guide-tabs");
    expect(learn).toContain('data-session-guide-tab="harness"');
    expect(learn.indexOf('data-session-guide-tab="commands"')).toBeLessThan(
      learn.indexOf('data-session-guide-tab="harness"'),
    );
    expect(learn.indexOf('data-session-guide-tab="harness"')).toBeLessThan(
      learn.indexOf('data-session-guide-tab="help"'),
    );
    expect(learn).toContain("grid-cols-3");
    expect(learn).toContain(">help<");
    expect(learn).toContain("data-session-commands");
    expect(learn).not.toContain("data-session-board-tools");
    expect(learn).not.toContain(">board<");
    expect(learn).not.toContain('data-session-command="commit"');
    expect(learn).toContain('data-session-command="dictate"');
    expect(learn).not.toContain("data-ile-craft-insight");
    expect(learn).toContain("data-ile-canvas-dictate");
    expect(learn).not.toContain("data-session-commit");
    expect(learn).not.toContain("data-ile-command-index");
    expect(learn).toContain('data-session-command="pointer"');
    expect(learn).toContain("data-ile-canvas-pointer");
    for (const command of ILE_WORK_CANVAS_COMMANDS) {
      expect(learn).toContain(`data-session-command="${command.id}"`);
      expect(learn).toContain(`>${command.label}<`);
      expect(learn).toContain(`data-ile-command-mark="${command.id}"`);
      expect(learn).toContain("disabled");
    }
    expect(learn).not.toContain("data-accelerando-mark");
    expect(learn).not.toContain(">01<");
    expect(learn).not.toContain(">02<");
    expect(learn).toContain('data-session-command="auto-layout"');
    expect(learn).not.toContain('data-session-command="developer-mode"');
    expect(learn).toContain('role="switch"');
    expect(learn).toContain("data-session-auto-layout-track");
    expect(learn).not.toContain("data-session-developer-mode-track");
    expect(learn).not.toContain("Developer mode");
    expect(learn).toContain('data-session-command="breakdown"');
    expect(learn).toContain('data-session-command="concepts"');
    expect(learn).not.toContain('data-session-command="define"');
    expect(learn).not.toContain('data-session-command="answer"');
    expect(ILE_WORK_CANVAS_COMMANDS.find((command) => command.id === "focus")?.label).toBe("Focus");
    expect(ILE_WORK_CANVAS_COMMANDS.find((command) => command.id === "next")?.label).toBe("Next");
    expect(learn).toContain('data-session-command="next"');
    expect(ILE_WORK_CANVAS_COMMANDS.find((command) => command.id === "draw")?.label).toBe("Do/run");
    expect(ILE_WORK_CANVAS_COMMANDS.find((command) => command.id === "simplify")?.tooltip).toMatch(
      /term, make the meaning plain/i,
    );
    expect(ILE_WORK_CANVAS_COMMANDS.map((command) => command.id as string)).not.toContain("check");
    expect(ILE_WORK_CANVAS_COMMANDS.map((command) => command.id as string)).not.toContain("split");
    expect(learn).not.toContain('data-session-command="split"');

    const inert = renderToStaticMarkup(
      createElement(SessionGuidePanel, { guide: "verification", inertCommands: true }),
    );
    expect(inert).toContain("data-session-commands-inert");
    expect(inert).not.toContain("The board is still opening.");
    expect(inert).not.toContain(" disabled=");
    expect(inert).toContain('data-session-command="draw"');
    expect(inert).toContain('data-session-command="pointer"');
    expect(inert).toContain('data-session-command="auto-layout"');

    const verify = renderToStaticMarkup(createElement(SessionGuidePanel, { guide: "verification" }));
    expect(verify).toContain('data-session-guide-tab="commands"');
    expect(verify).toContain('data-session-guide-tab="help"');
    expect(verify).not.toContain('data-session-guide-tab="harness"');
    expect(verify).toContain("grid-cols-2");
    expect(verify).not.toContain("grid-cols-3");
    expect(verify).not.toContain('data-session-command="focus"');
    expect(verify).not.toContain('data-session-command="next"');
    expect(verify).not.toContain('data-session-command="answer"');
    expect(verify).toContain('data-session-command="draw"');
    expect(verify).toContain('data-session-command="pointer"');
    expect(verify).toContain('data-session-command="auto-layout"');
    expect(verify).not.toContain('data-session-command="developer-mode"');
    expect(verify).toContain('role="switch"');
    expect(verify).toContain('data-session-command="breakdown"');
    expect(verify).toContain('data-session-command="concepts"');
    expect(verify).not.toContain('data-session-command="define"');
    expect(verify).not.toContain('data-session-command="split"');

    const en = JSON.parse(readFileSync(join(ROOT, "messages/en.json"), "utf8")) as {
      onboardingGuide: { scout: { step3: { body: string } } };
    };
    expect(SESSION_INSTRUCTIONS.calibrate).not.toBe(en.onboardingGuide.scout.step3.body);
    expect(SESSION_INSTRUCTIONS.calibrate).toMatch(/tap every question/i);
    expect(SESSION_INSTRUCTIONS.calibrate).toMatch(/screens get finer or stop on their own/i);
    expect(SESSION_INSTRUCTIONS.calibrate).toMatch(/additional question to work through at the end/i);
    expect(SESSION_INSTRUCTIONS.calibrate).not.toMatch(/hidden state/i);
    expect(SESSION_INSTRUCTIONS.calibrate).not.toMatch(/out loud|later Learn/i);
    expect(SESSION_INSTRUCTIONS.learn).toContain("work canvas");
    expect(SESSION_INSTRUCTIONS.learn).toContain("Commands");
    expect(SESSION_INSTRUCTIONS.learn).not.toContain("commit (insight)");
    expect(SESSION_INSTRUCTIONS.learn).not.toContain("takeaway");
    expect(SESSION_INSTRUCTIONS.learn).not.toMatch(/hidden state|posterior/i);
    expect(SESSION_INSTRUCTIONS.learn).not.toMatch(/hidden cause/);
    expect(SESSION_INSTRUCTIONS.verification).not.toContain("Distance");
    expect(SESSION_INSTRUCTIONS.verification).toContain("End session");
    expect(SESSION_INSTRUCTIONS.verification).toMatch(/stored/i);
    expect(SESSION_INSTRUCTIONS.verification).not.toMatch(/generative model|cheapest policy/i);
    for (const text of Object.values(SESSION_INSTRUCTIONS)) {
      expect(text).not.toMatch(/\b(Close|Keep|Discard|Insight)\b/);
    }
    expect(SESSION_BRIEFING_INTRO.calibrate).toMatch(/tap every question/i);
    expect(SESSION_BRIEFING_INTRO.calibrate).not.toMatch(/hidden state|What would you need to settle about/i);
    expect(SESSION_BRIEFING_INTRO.verification).not.toMatch(/Distance/);
    expect(SESSION_BRIEFING_INTRO.verification).not.toMatch(/hidden state|What would you need to settle about/i);
    for (const text of Object.values(SESSION_BRIEFING_INTRO)) {
      expect(text).not.toMatch(/\$\{|What would you need to settle about|in This region/i);
    }

    const source = readFileSync(join(ROOT, "components/session-view/session-guide-panel.tsx"), "utf8");
    expect(source).toContain("IleCanvasDictateButton");
    expect(source).not.toContain("onAsk=");
    expect(source).toContain("onRun=");
    expect(source).toContain("bridge?.dictate?.run(text)");
    expect(source).not.toContain("IleCraftInsightButton");
    expect(source).not.toContain("ileCanvasCraftInsightUsable");
    expect(source).not.toContain("Boolean(bridge?.craft)");
    expect(source).toContain("SessionHarnessPanel");
    expect(source).toContain("data-session-instructions");
    expect(source).toContain('data-session-guide-tab="help"');
    expect(source).toContain("grid-cols-3");
    expect(source).toContain("grid-cols-2");
    expect(source).toContain("text-center");
    expect(source).not.toContain("Commands use the marks selected on the canvas.");
    expect(source).not.toContain("Select marks on the canvas first.");
    expect(learn).not.toContain("Select marks on the canvas first.");
    expect(source).not.toContain("CommandPlate");
    expect(source).toContain("auto-rows-fr");
    expect(source).toContain("SessionCommandCheatsheet");
    expect(source).toContain("ILE_WORK_CANVAS_CHEATSHEET_LABEL");
    expect(source).toContain("data-session-command-cheatsheet-open");
    expect(source).toContain("shrink-0 border-t border-white/20 px-3 py-2");
    expect(source).not.toContain("mt-4 w-full border border-white/45");
    const sheet = renderToStaticMarkup(
      createElement(SessionCommandCheatsheet, { guide: "learn", open: true, onClose: () => {} }),
    );
    expect(sheet).toContain("max-w-xl");
    expect(sheet).toContain("max-h-[min(42rem,calc(100vh-2rem))]");
    expect(sheet).toContain("data-session-command-cheatsheet-mac");
    expect(sheet).toContain(ILE_WORK_CANVAS_SHORTCUT_MOD_HINT);
    expect(sheet).toContain("⌥F");
    expect(sheet).toContain("Alt+F");
    expect(sheet).toContain("⌥L");
    expect(sheet).toContain("Alt+L");
    expect(sheet).toContain('data-session-command-cheatsheet-row="pointer"');
    expect(sheet).toContain(">K<");
    expect(ileWorkCanvasCommandShortcutAppleLabel("s")).toBe("⌥S");
    expect(ileWorkCanvasCommandShortcutAltLabel("s")).toBe("Alt+S");
    expect(ileWorkCanvasCommandShortcutKeyFromEvent({ altKey: true, code: "KeyS", key: "ß" })).toBe("s");
    expect(ileWorkCanvasCommandShortcutKeyFromEvent({ altKey: true, code: "KeyF", key: "ƒ" })).toBe("f");
    expect(ileWorkCanvasCommandShortcutKeyFromEvent({ altKey: true, metaKey: true, code: "KeyS", key: "s" })).toBeNull();
    expect(source).not.toContain("data-session-commit");
    expect(source).not.toContain("grid-rows-4");
    expect(source).not.toContain("grid-rows-[minmax(0,3fr)_minmax(0,1fr)_auto]");
    expect(source).toContain("data-session-commands");
    expect(source).toContain("overflow-hidden");
    expect(source).not.toMatch(/data-session-commands[^>]*overflow-y-auto/);
    expect(source).not.toMatch(/text-(red|green|amber|emerald|yellow|blue|orange|rose|lime)-/);

    const plates = readFileSync(join(ROOT, "components/excalidraw-canvas/command-plate.tsx"), "utf8");
    expect(plates).toContain("ILE_CANVAS_COMMAND_SIDEBAR_CLASS");
    expect(plates).toContain("ILE_CANVAS_COMMAND_SIDEBAR_COMMIT_CLASS");
    expect(plates).toContain("ILE_CANVAS_COMMAND_SIDEBAR_COMMIT_BAR_CLASS");
    expect(plates).toContain("min-h-[3.25rem]");
    expect(plates).toContain("AutoLayoutToggle");
    expect(plates).not.toContain("DeveloperModeToggle");
    expect(plates).not.toContain('data-session-command="developer-mode"');
    expect(plates).toContain('role="switch"');
    expect(plates).toContain("bg-white");
    expect(plates).toContain("flex-row");
    expect(plates).toContain("h-full min-h-0");
    expect(plates).toContain("[container-type:size]");
    expect(plates).toContain("text-[clamp(9px,14cqh,12px)]");
    expect(plates).toContain("h-[clamp(0.75rem,24cqh,1.15rem)]");
    expect(plates).not.toContain("min-h-[4.75rem]");

    const provider = readFileSync(join(ROOT, "components/session-view/session-policy-context.tsx"), "utf8");
    expect(provider).toContain("<SessionCommandBridgeProvider>{children}</SessionCommandBridgeProvider>");
    expect(provider).toContain("<SessionPolicyInferLoop");
  });

  it("keeps slash drafts on the live catalog and leaves /ask as free text", () => {
    expect(ileCanvasCommandDraft("/ask what holds").exactId).toBeNull();
    expect(ileCanvasCommandDraft("/ask what holds").rest).toBe("what holds");
    expect(ileCanvasCommandDraft("/answer").exactId).toBeNull();
    expect(ileCanvasCommandDraft("/focus").exactId).toBe("focus");
    expect(ileCanvasCommandDraft("/draw").exactId).toBe("draw");
    expect(ileCanvasCommandDraft("/run").exactId).toBe("draw");
    expect(ileCanvasCommandDraft("/do").exactId).toBe("draw");
    expect(ileCanvasCommandDraft("/define").exactId).toBeNull();
    expect(ileCanvasCommandDraft("/check").exactId).toBeNull();
  });

  it("writes a contextual Harness next line without action labels", () => {
    expect(
      sessionHarnessNextLine({
        suggestion: "Stay with the ray and mark the end that is still open.",
        inferenceLabel: "Forage",
        fallback: SESSION_HARNESS_FALLBACK.learn,
      }),
    ).toBe("Stay with the ray and mark the end that is still open.");
    expect(
      sessionHarnessNextLine({
        suggestion: "Keep",
        inferenceLabel: "Open the next still on this line.",
        fallback: SESSION_HARNESS_FALLBACK.learn,
      }),
    ).toBe("Open the next still on this line.");
    expect(
      sessionHarnessNextLine({
        suggestion: "Insight",
        inferenceLabel: "Close",
        fallback: SESSION_HARNESS_FALLBACK.calibrate,
      }),
    ).toBe(SESSION_HARNESS_FALLBACK.calibrate);
    for (const text of Object.values(SESSION_HARNESS_FALLBACK)) {
      expect(text).not.toMatch(/\b(Close|Keep|Discard|Insight|Forage|Exploit|Avoid|Infer)\b/);
    }
    expect(SESSION_HARNESS_FALLBACK.calibrate).toMatch(/tap every question/i);
    expect(SESSION_HARNESS_FALLBACK.calibrate).not.toMatch(/hidden state/i);

    const hint = "Stay with the ray and mark the end that is still open.";
    expect(
      sessionHarnessFocusLine({
        guide: "learn",
        suggestion: hint,
        inferenceLabel: "Forage",
      }),
    ).toBe(hint);
    expect(
      sessionHarnessFocusLine({
        guide: "calibrate",
        suggestion: hint,
        inferenceLabel: hint,
      }),
    ).toBe(SESSION_HARNESS_FALLBACK.calibrate);
    expect(
      sessionHarnessFocusLine({
        guide: "verification",
        suggestion: hint,
        inferenceLabel: hint,
      }),
    ).toBe(hint);
    expect(
      sessionHarnessFocusLine({
        guide: "verification",
        suggestion: "Keep",
        inferenceLabel: "Insight",
      }),
    ).toBe(SESSION_HARNESS_FALLBACK.verification);
    const hereModel: SessionBranchModel = {
      chapterTitle: "Just war",
      rootId: "here",
      focusId: "here",
      step: 0,
      boardNotes: [],
      branches: [
        {
          id: "here",
          parentId: null,
          title: "Last resort",
          question: "When is force last?",
          territory: "force",
          observation: "Stay with last resort.",
          depth: 0,
          status: "open",
          edges: [
            { toId: "cheap", price: 8 },
            { toId: "dear", price: 40 },
          ],
        },
        {
          id: "cheap",
          parentId: "here",
          title: "Peaceful options",
          question: "Which peaceful option is still open?",
          territory: "force",
          observation: "Name the remaining peaceful option.",
          depth: 1,
          status: "open",
          edges: [{ toId: "deeper", price: 10 }],
        },
        {
          id: "deeper",
          parentId: "cheap",
          title: "Exhaustion",
          question: "Have peaceful means been exhausted?",
          territory: "force",
          observation: "Name what is still untried.",
          depth: 2,
          status: "open",
          edges: [],
        },
        {
          id: "dear",
          parentId: "here",
          title: "Proportionality",
          question: "Is the means proportional?",
          territory: "force",
          observation: "Check the means.",
          depth: 1,
          status: "open",
          edges: [],
        },
      ],
    };
    expect(sessionHarnessHereLine(hereModel)).toBe("When is force last?");
    expect(sessionHarnessExploreLine({ model: hereModel })).toEqual({
      text: "Which peaceful option is still open?",
      sameAsHere: false,
      toId: "cheap",
    });
    expect(
      sessionHarnessExploreLine({
        model: hereModel,
        placedIds: ["cheap"],
      }),
    ).toEqual({
      text: "Is the means proportional?",
      sameAsHere: false,
      toId: "dear",
    });
    expect(
      sessionHarnessExploreLine({
        model: hereModel,
        placedIds: ["cheap", "dear"],
      }),
    ).toEqual({
      text: "Have peaceful means been exhausted?",
      sameAsHere: false,
      toId: "deeper",
    });
    expect(
      sessionHarnessExploreLine({
        model: {
          ...hereModel,
          branches: hereModel.branches
            .filter((branch) => branch.id === "here")
            .map((branch) => ({ ...branch, edges: [] })),
        },
      }),
    ).toEqual({ text: "", sameAsHere: false, toId: null });

    const harness = readFileSync(join(ROOT, "components/session-view/session-harness-panel.tsx"), "utf8");
    expect(harness).toContain("sessionHarnessFocusLine");
    expect(harness).toContain("data-session-harness-next");
    expect(harness).not.toContain("SessionBranchFieldMap");
    expect(harness).not.toContain("data-session-branch-field-map");
    expect(harness).not.toContain("SESSION_HARNESS_FALLBACK[guide]");
    expect(harness).toContain("LearnHiddenStatesModal");
    expect(harness).toContain('guide === "learn"');
    const learnHarness = renderToStaticMarkup(createElement(SessionHarnessPanel, { guide: "learn" }));
    expect(learnHarness).toContain("data-session-harness-hidden-states");
    expect(learnHarness).toContain(LEARN_HIDDEN_STATES_BUTTON_LABEL);
    expect(
      renderToStaticMarkup(createElement(SessionHarnessPanel, { guide: "calibrate" })),
    ).not.toContain("data-session-harness-hidden-states");
    expect(
      renderToStaticMarkup(createElement(SessionHarnessPanel, { guide: "verification" })),
    ).not.toContain("data-session-harness-hidden-states");
    const modal = readFileSync(
      join(ROOT, "components/session-view/learn-hidden-states-modal.tsx"),
      "utf8",
    );
    expect(modal).toContain("DialogFrame");
    expect(modal).toContain('testId="learn-hidden-states"');
    expect(modal).toContain("learnVisitedHiddenStateIds");
    expect(modal).toContain("WorkspaceUnsysSeedGraph");
    expect(modal).not.toContain("SessionBranchFieldMap");
    expect(modal).toContain("visitedIds={visitedIds}");
    expect(modal).toContain("loadedIds={loadedIds}");
    expect(modal).toContain("LearnHiddenStatesTree");
    expect(modal).toContain("sessionBranchCheapestTransition");
    expect(modal).toContain("data-learn-hidden-states-transition");
    expect(modal).toContain("LEARN_HIDDEN_STATES_SUGGESTION_LABEL");
  });
});
