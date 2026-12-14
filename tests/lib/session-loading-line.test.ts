import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  curiosityHookFromUnknown,
  formatSessionLoadingLine,
  matchTopicHookId,
  SESSION_LOADING_QUOTES,
  SESSION_TOPIC_HOOKS,
  sessionLoadingLine,
  sessionLoadingLocale,
  stableIndex,
} from "@/lib/session-loading-line";

const ROOT = join(__dirname, "../..");

describe("session loading line", () => {
  it("prefers an explicit hook on a settings-like object", () => {
    const line = sessionLoadingLine({
      settings: { curiosity_hook: "  A custom hook about chance.  " },
      topic: "Conditional probability",
    });
    expect(line).toEqual({
      kind: "hook",
      text: "A custom hook about chance.",
      attribution: null,
    });
  });

  it("matches English and Portuguese probability keywords", () => {
    expect(matchTopicHookId("Conditional probability in a class of 30")).toBe("probability");
    expect(
      matchTopicHookId(
        "Probabilidade condicional numa turma de 30 alunos",
      ),
    ).toBe("probability");
    const pt = sessionLoadingLine({
      topic: "Probabilidade condicional numa turma de 30 alunos",
    });
    expect(pt.kind).toBe("hook");
    expect(pt.text).toContain("Monty Hall");
    expect(pt.text.startsWith("Em 1990")).toBe(true);
  });

  it("does not treat anatomy as chemistry or aftermath as math", () => {
    expect(matchTopicHookId("Human anatomy and primary care")).toBe(null);
    expect(matchTopicHookId("The aftermath of the lecture")).toBe(null);
  });

  it("picks a stable quote when no topic matches", () => {
    const a = sessionLoadingLine({ title: "Workspace", seed: "flow-1" });
    const b = sessionLoadingLine({ title: "Workspace", seed: "flow-1" });
    expect(a).toEqual(b);
    expect(a.kind).toBe("quote");
    expect(a.attribution).toBeTruthy();
    expect(SESSION_LOADING_QUOTES.some((row) => row.text === a.text)).toBe(true);
    expect(formatSessionLoadingLine(a)).toContain(a.attribution!);
    expect(formatSessionLoadingLine(a)).not.toContain("—");
  });

  it("keeps quote choice stable for the same seed", () => {
    expect(stableIndex("flow-1", SESSION_LOADING_QUOTES.length)).toBe(
      stableIndex("flow-1", SESSION_LOADING_QUOTES.length),
    );
  });

  it("reads only known hook keys and ignores empty strings", () => {
    expect(curiosityHookFromUnknown({ title: "No hook here" })).toBe(null);
    expect(curiosityHookFromUnknown({ loadingHook: "   " })).toBe(null);
    expect(curiosityHookFromUnknown({ loadingHook: "Look closer at the figure." })).toBe(
      "Look closer at the figure.",
    );
  });

  it("detects Portuguese from locale or from the flow text", () => {
    expect(sessionLoadingLocale("pt-PT", "algebra")).toBe("pt");
    expect(sessionLoadingLocale("en", "uma turma de alunos")).toBe("pt");
    expect(sessionLoadingLocale("en", "conditional probability")).toBe("en");
  });

  it("covers every curated topic with both language variants", () => {
    expect(SESSION_TOPIC_HOOKS.map((row) => row.id)).toEqual([
      "probability",
      "calculus",
      "algebra",
      "physics",
      "programming",
      "geometry",
      "numberTheory",
      "chemistry",
      "biology",
      "mathematics",
    ]);
    for (const hook of SESSION_TOPIC_HOOKS) {
      expect(hook.text.en.trim().length).toBeGreaterThan(20);
      expect(hook.text.en).not.toContain("—");
      expect(hook.text.pt.trim().length).toBeGreaterThan(20);
    }
    for (const quote of SESSION_LOADING_QUOTES) {
      expect(quote.attribution.trim()).toBeTruthy();
      expect(quote.text.trim().length).toBeGreaterThan(20);
    }
  });
});

describe("learner loading copy no longer rotates tips", () => {
  it("removes the old start-tip strings from the session locale and settings", () => {
    const en = readFileSync(join(ROOT, "messages/en.json"), "utf8");
    const settings = readFileSync(join(ROOT, "lib/session-pregame-settings.ts"), "utf8");
    const loading = readFileSync(
      join(ROOT, "components/session-view/session-start-loading.tsx"),
      "utf8",
    );
    expect(en).not.toContain("Speak while you work. Speech is stored with the canvas.");
    expect(en).not.toContain("startTipSpeak");
    expect(settings).not.toContain("ILE_START_TIP");
    expect(loading).not.toContain("startTipsTitle");
    expect(loading).toContain("sessionLoadingLine");
  });
});
