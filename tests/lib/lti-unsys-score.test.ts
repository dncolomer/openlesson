import { describe, expect, it } from "vitest";
import {
  LTI_ACTIVITY_SCORE_MAXIMUM,
  LTI_AGS_TAG_AVERAGE,
  LTI_AGS_TAG_LATEST,
  LTI_UNSYS_SCORE_MAXIMUM,
  ltiActivityResultsUrl,
  ltiActivityScoreGiven,
  ltiAgsComment,
  ltiAlignmentBar,
  ltiPathStatus,
  ltiScaledAlignment,
  ltiUnsysScores,
  meanUnsysDistance,
} from "@/lib/lti/unsys-score";
import { LTI_AGS_SUBMISSION_REVIEW, agsScoresForUnsys, buildAgsActivityScore, buildUnsysLineItems } from "@/lib/lti/ags";
import { protocolDeepLinkLineItem } from "@/lib/lti/deep-link";

describe("lti unsys scores", () => {
  it("averages finite distances and reads projectedPolicy.distance", () => {
    expect(meanUnsysDistance([2, 4, 6])).toBe(4);
    const scores = ltiUnsysScores({
      latestRaw: { projectedPolicy: { distance: 10 } },
      distances: [10, 20, 30],
    });
    expect(scores.latest).toBe(10);
    expect(scores.average).toBe(20);
    expect(ltiAgsComment(scores)).toContain("On track");
    expect(ltiAgsComment(scores)).not.toContain("unsys_distance=");
  });

  it("builds latest and average AGS line items with submission review", () => {
    const items = buildUnsysLineItems({ flowName: "Ohm", resourceLinkId: "rl-1" });
    expect(items.map((item) => item.tag)).toEqual([LTI_AGS_TAG_LATEST, LTI_AGS_TAG_AVERAGE]);
    expect(items[0]?.submissionReview).toEqual(LTI_AGS_SUBMISSION_REVIEW);
    const posts = agsScoresForUnsys({
      userId: "sub-1",
      scores: { latest: 10, average: 20, observationCount: 3, scoredCount: 3 },
    });
    expect(posts[0]?.body.scoreGiven).toBe(900);
    expect(posts[0]?.body.scoreMaximum).toBe(LTI_UNSYS_SCORE_MAXIMUM);
    expect(posts[0]?.body.activityProgress).toBe("Completed");
    expect(posts[1]?.body.scoreGiven).toBe(800);
    expect(items[0]?.label).toContain("Uncertain Systems");
    expect(items[0]?.label).not.toMatch(/openlesson/i);
  });

  it("maps latest distance onto the activity column the same way the results table does", () => {
    expect(ltiActivityScoreGiven(0.2842)).toBe(99.72);
    expect(ltiActivityScoreGiven(10)).toBe(90);
    expect(ltiActivityScoreGiven(0)).toBe(100);
    expect(ltiActivityScoreGiven(null)).toBeNull();
    const body = buildAgsActivityScore({
      userId: "sub-1",
      scores: { latest: 10, average: 20, observationCount: 3, scoredCount: 3 },
    });
    expect(body.scoreGiven).toBe(90);
    expect(body.scoreMaximum).toBe(LTI_ACTIVITY_SCORE_MAXIMUM);
    expect(String(body.comment)).toContain("On track");
    expect(String(body.comment)).not.toContain("unsys_distance=");
  });
});

describe("lti alignment mapping", () => {
  it("maps on-track distance to the top of each line item scale", () => {
    expect(ltiScaledAlignment(0, 100)).toBe(100);
    expect(ltiScaledAlignment(0, 1000)).toBe(1000);
    expect(ltiScaledAlignment(10, 1000)).toBe(900);
    expect(ltiScaledAlignment(100, 1000)).toBe(0);
    expect(ltiScaledAlignment(null, 1000)).toBeNull();
  });

  it("classifies on track, drifting, and far off from distance", () => {
    expect(ltiPathStatus(0)).toBe("on_track");
    expect(ltiPathStatus(0.28)).toBe("on_track");
    expect(ltiPathStatus(15)).toBe("on_track");
    expect(ltiPathStatus(25)).toBe("drifting");
    expect(ltiPathStatus(80)).toBe("far_off");
    expect(ltiPathStatus(null)).toBeNull();
  });
});

describe("lti AGS feedback formatter", () => {
  const resultsUrl = "https://uncertain.systems/lti/results/flow-tok";

  it("explains on track with one attempt in plain language", () => {
    const text = ltiAgsComment(
      { latest: 0, average: 0, observationCount: 1, scoredCount: 1 },
      { resultsUrl },
    );
    expect(text).toContain("On track. This work sits on the class's typical path.");
    expect(text).toContain(`On track ${ltiAlignmentBar(100)} far off`);
    expect(text).toContain("[##########]");
    expect(text).toContain("Latest is this attempt. Average is across attempts.");
    expect(text).toContain(
      "Based on 1 attempt. With only one attempt, latest and average are the same.",
    );
    expect(text).toContain(resultsUrl);
    expect(text).toContain("Moodle Grade on this activity opens that class overview.");
    expect(text).toContain("Uncertain Systems");
    expect(text).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(/\bskill\b/i);
    expect(text).not.toMatch(/scoring|profiling|landed|anonymous|cheating|proctoring/i);
    expect(text).not.toContain("<");
    expect(text).not.toContain("unsys_distance=");
  });

  it("explains drifting across attempts", () => {
    const text = ltiAgsComment({
      latest: 25,
      average: 30,
      observationCount: 4,
      scoredCount: 4,
    });
    expect(text).toContain("Drifting. This work sits a little off the class's typical path.");
    expect(text).toContain(ltiAlignmentBar(75));
    expect(text).toContain("Based on 4 attempts.");
    expect(text).not.toContain("With only one attempt");
  });

  it("explains well off the class path", () => {
    const text = ltiAgsComment({
      latest: 80,
      average: 70,
      observationCount: 2,
      scoredCount: 2,
    });
    expect(text).toContain("Well off the class path. This work sits far from the class's typical path.");
    expect(text).toContain(ltiAlignmentBar(20));
    expect(text).toContain("[##--------]");
  });

  it("builds a results URL without extra env", () => {
    expect(ltiActivityResultsUrl("https://uncertain.systems/", "flow tok")).toBe(
      "https://uncertain.systems/lti/results/flow%20tok",
    );
    expect(ltiActivityResultsUrl("", "tok")).toBeUndefined();
  });

  it("declares submission review on the deep-link line item", () => {
    expect(protocolDeepLinkLineItem("Ohm", "tok").submissionReview).toEqual(LTI_AGS_SUBMISSION_REVIEW);
  });
});
