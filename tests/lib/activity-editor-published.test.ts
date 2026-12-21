import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ActivityCreatedSummary } from "@/components/activity-editor/activity-created-summary";
import { AudienceProvider } from "@/components/audience/audience-provider";
import {
  activityEditorPublishBody,
  emptyActivityEditorDraft,
} from "@/lib/activity-editor/draft";
import {
  activityAbsoluteUrl,
  activityEmbedSnippet,
  activityManagePath,
  activityParticipantPath,
  activityPublishedFromDraft,
} from "@/lib/activity-editor/published";
import { commandsJsonFromStudentTools } from "@/lib/lti/student-tools";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

describe("activity published summary", () => {
  it("keeps exercise duration independent of the reference timer", () => {
    const payload = emptyActivityEditorDraft({
      durationMinutes: "25",
      reference: {
        status: "saved",
        scene: null,
        itemCount: 1,
        elapsedSeconds: 60,
        durationMinutes: 10,
        updatedAt: null,
      },
    });
    const publish = activityEditorPublishBody(payload, { type: "create_protocol" });
    expect(publish.durationMinutes).toBe("25");
    expect(publish.createReference).toBe("1");
  });

  it("builds participant and author URLs plus an embed snippet", () => {
    const participant = activityParticipantPath("pub-1");
    const manage = activityManagePath("pub-1", "signed");
    expect(participant).toBe("/a/pub-1");
    expect(manage).toBe("/results/pub-1");
    expect(activityManagePath("pub-1", "lti")).toBe("/lti/results/pub-1");
    const url = activityAbsoluteUrl("https://uncertain.systems", participant);
    expect(url).toBe("https://uncertain.systems/a/pub-1");
    const embed = activityEmbedSnippet(url, "Bayes");
    expect(embed).toContain("<iframe");
    expect(embed).toContain(url);
    expect(embed).toContain("Bayes");
  });

  it("renders the hosted thank-you page with both share links", () => {
    const summary = activityPublishedFromDraft({
      activityId: "flow-1",
      publicToken: "pub-1",
      name: "Medical test Bayes",
      problem: "A test is 99% accurate. Prevalence is 0.5%. What is P(disease | positive)?",
      durationMinutes: "20",
      commands: commandsJsonFromStudentTools({ presetIds: ["answer_box"] }),
      referenceReady: true,
    });
    const html = renderToStaticMarkup(
      createElement(
        AudienceProvider,
        { audience: "signed" },
        createElement(ActivityCreatedSummary, {
          summary,
          origin: "https://uncertain.systems",
          audience: "signed",
        }),
      ),
    );
    expect(html).toContain("data-activity-created");
    expect(html).toContain("Thank you. This activity is ready.");
    expect(html).toContain("Medical test Bayes");
    expect(html).toContain("20 min");
    expect(html).toContain("Answer box");
    expect(html).toContain("https://uncertain.systems/a/pub-1");
    expect(html).toContain("https://uncertain.systems/results/pub-1");
    expect(html).toContain("/a/pub-1");
    expect(html).toContain("/results/pub-1");
    expect(html).toContain("iframe src=");
    expect(html).toContain("data-activity-share=\"participant\"");
    expect(html).toContain("data-activity-share=\"manage\"");
    expect(html).toContain("data-activity-share=\"embed\"");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("\u2014");
  });
});
