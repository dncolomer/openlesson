import { describe, expect, it } from "vitest";
import {
  stripCommandMetaWrapper,
  stripLearnerFacingWrappers,
  stripSessionFormatWrapper,
} from "@/lib/session-format-wrapper";
import {
  applyIleXaiTurnToWorkCanvas,
  emptyIleWorkCanvasScene,
  parseIleXaiCanvasTurn,
} from "@/lib/work-canvas/work-canvas";

describe("learner-facing wrappers", () => {
  it("strips Check/ask placement chatter and leaves a direct answer", () => {
    expect(
      stripCommandMetaWrapper(
        "Your question sits in the right place (After Check/Ask). Last resort requires exhausting peaceful means first.",
      ),
    ).toBe("Last resort requires exhausting peaceful means first.");
    expect(
      stripLearnerFacingWrappers("Your question sits in the right place (After Check/Ask)."),
    ).toBe("");
    expect(stripLearnerFacingWrappers("plain prose reply with no JSON")).toBe(
      "plain prose reply with no JSON",
    );
    expect(
      stripLearnerFacingWrappers(
        "Your question sits in the right place (After Check/Ask). last resort requires exhausting peaceful means first.",
      ),
    ).toBe("Last resort requires exhausting peaceful means first.");
    expect(stripSessionFormatWrapper("plain prose reply with no JSON")).toBe(
      "plain prose reply with no JSON",
    );
    expect(
      stripSessionFormatWrapper(
        "In a topic-horizon conversation, compare two AVL rotations on the same insert.",
      ),
    ).toBe("Compare two AVL rotations on the same insert.");
    expect(
      stripLearnerFacingWrappers("As your practice coach, name the two bodies in the inverse-square law."),
    ).toBe("Name the two bodies in the inverse-square law.");
    const parsed = parseIleXaiCanvasTurn("plain prose reply with no JSON");
    expect(parsed.text).toBe("plain prose reply with no JSON");
    const stacked = applyIleXaiTurnToWorkCanvas(emptyIleWorkCanvasScene(), parsed);
    expect(
      stacked.elements.some(
        (el) => (el.originalText || el.text) === "plain prose reply with no JSON",
      ),
    ).toBe(true);
  });
});
