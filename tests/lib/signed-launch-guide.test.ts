import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");
const GUIDE = "docs/integrations/non-lti/SKILL.md";
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

describe("non-LTI integration guide", () => {
  it("exists and stays within product copy rules", () => {
    expect(existsSync(join(ROOT, GUIDE))).toBe(true);
    const text = readFileSync(join(ROOT, GUIDE), "utf8");
    expect(text).toMatch(/^---\nname: non-lti-integration\n/);
    expect(text).toContain("Uncertain Systems");
    expect(text).toContain("POST /api/v3/launches");
    expect(text).toContain("path_alignment");
    expect(text).toContain("feedback_text");
    expect(text).toContain("X-Uncertain-Systems-Signature");
    expect(text).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(BANNED);
    expect(text).not.toMatch(/full privacy/i);
    const withoutFence = text.replace(/```[\s\S]*?```/g, "");
    expect(withoutFence.toLowerCase()).not.toMatch(/\bskill\b/);
    expect(text).toContain("/lti/deep-link/editor");
    expect(text).toContain("/editor/{draft}");
    expect(text).toContain("/v/{public_token}");
    expect(text).toContain("/lti/results/{public_token}");
    expect(text).toContain("neutral wording");
    expect(text).toMatch(/alias of `user`/);
    expect(text).toContain("Group overview");
    expect(text).toContain("return_label");
    expect(text).toContain("Back to {label}");
    expect(text).toContain("does not send `activity.completed`");
    expect(text).toContain("reopens that activity");
    expect(text).toContain("activity_revision");
    expect(text).toContain("content_revision");
    expect(text).toContain("Edit activity");
  });
});
