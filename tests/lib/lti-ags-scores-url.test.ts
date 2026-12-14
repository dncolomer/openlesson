import { afterEach, describe, expect, it, vi } from "vitest";
import { agsResourceLineItemUrl, agsScoresUrl } from "@/lib/lti/ags";
import { postLtiUnsysGrades } from "@/lib/lti/ags-post";
import { LTI_ACTIVITY_SCORE_MAXIMUM } from "@/lib/lti/unsys-score";
import type { LtiLaunchSession } from "@/lib/lti/session";

vi.mock("@/lib/lti/platform-token", () => ({
  requestLtiPlatformToken: async () => "tok",
}));

const sessionBase: LtiLaunchSession = {
  launchId: "l1",
  platformId: "p1",
  organizationId: "o1",
  issuer: "https://moodle.example",
  clientId: "cid",
  sub: "user-9",
  identity: "lti:https://moodle.example:user-9",
  displayName: "Ada",
  email: "ada@school.edu",
  instructor: false,
  contextId: "c1",
  deploymentId: "d1",
  resourceLinkId: "rl",
  flowToken: "tok",
};

describe("agsScoresUrl", () => {
  it("inserts /scores before the query string", () => {
    expect(
      agsScoresUrl("https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem?type_id=1"),
    ).toBe("https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem/scores?type_id=1");
  });

  it("appends /scores to a plain line item URL", () => {
    expect(agsScoresUrl("https://lms.example/ags/lineitems/9")).toBe(
      "https://lms.example/ags/lineitems/9/scores",
    );
    expect(agsScoresUrl("https://lms.example/ags/lineitems/9/")).toBe(
      "https://lms.example/ags/lineitems/9/scores",
    );
  });

  it("reads the resource link lineitem from the AGS claim", () => {
    expect(
      agsResourceLineItemUrl({
        scope: [],
        lineitem: "https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem?type_id=1",
      }),
    ).toBe("https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem?type_id=1");
  });
});

describe("postLtiUnsysGrades", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts a normalized score to the launch lineitem when present", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    await postLtiUnsysGrades({
      session: {
        ...sessionBase,
        ags: {
          scope: ["https://purl.imsglobal.org/spec/lti-ags/scope/score"],
          lineitem:
            "https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem?type_id=1",
          lineitems: "https://lms.example/mod/lti/services.php/2/lineitems?type_id=1",
        },
      },
      flowName: "Demo",
      scores: { latest: 10, average: 20, observationCount: 3, scoredCount: 3 },
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toBe(
      "https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem/scores?type_id=1",
    );
    expect(String((init as RequestInit).method)).toBe("POST");
    const body = JSON.parse(String((init as RequestInit).body)) as {
      scoreGiven: number;
      scoreMaximum: number;
      comment?: string;
    };
    expect(body.scoreGiven).toBe(90);
    expect(body.scoreMaximum).toBe(LTI_ACTIVITY_SCORE_MAXIMUM);
    expect(String(body.comment)).toContain("On track");
    expect(String(body.comment)).toContain("https://uncertain.systems/lti/results/tok");
    expect(String(body.comment)).not.toContain("unsys_distance=");
  });
});
