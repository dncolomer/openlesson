import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ActivityCreatedSummary } from "@/components/activity-editor/activity-created-summary";
import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { ActivityLanguageSelect } from "@/components/activity-editor/activity-language-select";
import { AudienceProvider } from "@/components/audience/audience-provider";
import { activityPublishedFromDraft } from "@/lib/activity-editor/published";
import {
  activityEditorLanguageNames,
  activityEditorLocales,
} from "@/lib/activity-editor/languages";
import { activityEditorToolsSummary } from "@/lib/activity-editor/summary";
import { ACTIVITY_EDITOR_WIZARD_STEPS } from "@/lib/activity-editor/wizard";
import { commandsJsonFromStudentTools } from "@/lib/lti/student-tools";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function read(path: string) {
  return readFileSync(path, "utf8");
}

describe("activity editor wizard", () => {
  it("uses a wide three-step /demo shell instead of explainer cards", () => {
    const html = renderToStaticMarkup(createElement(ActivityEditor));
    expect(html).toContain("data-public-knowledge-region-shell");
    expect(html).toContain("max-w-7xl");
    expect(html).toContain("data-activity-wizard");
    expect(html).toContain("data-activity-wizard-stepper");
    expect(html).toContain("Task &amp; timing");
    expect(html).toContain("Canvas, tools &amp; language");
    expect(html).toContain("Reference solve");
    expect(html).toContain("data-activity-wizard-next");
    expect(html).toContain("data-activity-wizard-back");
    expect(html).toContain("data-hosted-appearance-toggle-inline");
    expect(html).toContain("Time limit");
    expect(html).toContain("data-activity-language-select");
    expect(html).toContain("data-activity-wizard-summary");
    expect(html).toContain("data-activity-editor-save");
    expect(html).toContain("data-activity-tags");
    expect(html).toContain("Add a tag");
    expect(html).toContain("Title or typo correction");
    expect(html).toContain('name="correction"');
    const source = read("components/activity-editor/activity-editor.tsx");
    expect(source).toContain('placeholder="Search problems"');
    expect(source).toContain('placeholder="Filter by tag"');
    expect(source).toContain("data-activity-wizard-footer");
    expect(source).not.toContain("sticky bottom-0");
    expect(html).toContain("data-activity-editor-field=\"name\"");
    expect(html).toContain("data-activity-editor-field=\"problem\"");
    expect(html).toContain("data-activity-editor-field=\"note\"");
    expect(html).not.toContain("data-lti-class-map");
    expect(html).not.toContain("data-uncertainty-tree-panel");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toMatch(/full privacy/i);
    expect(html).not.toContain("\u2014");
    expect(ACTIVITY_EDITOR_WIZARD_STEPS).toHaveLength(3);
  });

  it("keeps task fields controlled so poll and autosave cannot reset typing", () => {
    const source = read("components/activity-editor/activity-editor.tsx");
    expect(source).toContain('value={fields.name}');
    expect(source).toContain('value={fields.problem}');
    expect(source).toContain('value={fields.note}');
    expect(source).toContain("applyRemoteActivityEditorDraft");
    expect(source).toContain("incomingActivityEditorDraftIsStale");
    expect(source).toContain("ACTIVITY_EDITOR_AUTOSAVE_MS");
    expect(source).not.toContain("applyDraftToForm");
    expect(source).not.toContain("defaultValue={draft.name}");
    expect(source).not.toContain("defaultValue={draft.problem}");
    expect(source).not.toContain("defaultValue={draft.note}");
  });

  it("keeps language options on the shared locale helper", () => {
    const html = renderToStaticMarkup(
      createElement(ActivityLanguageSelect, { value: "en", onChange: () => undefined }),
    );
    expect(activityEditorLocales.length).toBeGreaterThan(3);
    expect(html).toContain("data-activity-language-options");
    for (const locale of activityEditorLocales) {
      expect(html).toContain(`data-activity-language="${locale}"`);
      expect(html).toContain(activityEditorLanguageNames[locale]);
    }
    expect(read("lib/activity-editor/languages.ts")).toContain("spokenLocales");
    expect(read("lib/activity-editor/languages.ts")).toContain("lib/tutoring-languages");
  });

  it("summarizes selected tools without inventing extra labels", () => {
    expect(activityEditorToolsSummary("")).toBe("Canvas only");
    const json = commandsJsonFromStudentTools({
      presetIds: ["answer_box"],
      powerToolIds: ["simplify"],
    });
    expect(activityEditorToolsSummary(json)).toContain("Answer box");
    expect(activityEditorToolsSummary(json)).not.toBe("Canvas only");
  });
});

describe("hosted activity thank you", () => {
  it("keeps participant and group links, details, and create another", () => {
    const html = renderToStaticMarkup(
      createElement(
        AudienceProvider,
        { audience: "signed" },
        createElement(ActivityCreatedSummary, {
          summary: activityPublishedFromDraft({
            activityId: "act-1",
            publicToken: "pub-1",
            name: "Bayes",
            durationMinutes: "20",
            conversationLanguage: "en",
            commands: "",
            referenceReady: false,
          }),
          origin: "https://uncertain.systems",
          audience: "signed",
        }),
      ),
    );
    expect(html).toContain("data-activity-editor-thank-you");
    expect(html).toContain("data-public-knowledge-region-shell");
    expect(html).toContain("max-w-7xl");
    expect(html).toContain("Thank you");
    expect(html).toContain("Participant link");
    expect(html).toContain("Group results");
    expect(html).toContain("/a/pub-1");
    expect(html).toContain("/results/pub-1");
    expect(html).toContain("data-activity-created-copy=\"participant\"");
    expect(html).toContain("data-activity-created-open=\"participant\"");
    expect(html).toContain("data-activity-created-copy=\"group\"");
    expect(html).toContain("data-activity-created-open=\"group\"");
    expect(html).toContain("Activity details");
    expect(html).toContain("Bayes");
    expect(html).toContain("20 min");
    expect(html).toContain("English");
    expect(html).toContain("Canvas only");
    expect(html).toContain("Create another");
    expect(html).toContain("data-hosted-appearance-toggle-inline");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("\u2014");
    expect(html).not.toContain("Class view");
    expect(html).toContain("group");
  });
});
