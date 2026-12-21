import { createElement } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  LtiActivityResultsForbidden,
  LtiActivityResultsView,
} from "@/components/lti/lti-activity-results";
import {
  emptyWheelLtiActivityResults,
  sampleLtiActivityResults,
} from "@/lib/lti/activity-results-fixture";
import {
  distanceHistogram,
  isOrgScopedLtiLearner,
  learnerDisplayLabel,
  nearestClusterIdFromDistances,
  normalizeUnsysRadius,
  presentLtiActivityLearners,
} from "@/lib/lti/activity-results";
import { placeLtiClusterWheel } from "@/lib/lti/activity-results-layout";
import {
  hostedResultsPersonPath,
  ltiInstructorResultsPath,
  signedReviewerResultsPath,
  ltiLearnerPreviewPath,
  ltiPostLaunchPath,
  ltiResourceLinkRedirectPath,
  protocolPublicPathForSession,
  type LtiLaunchSession,
} from "@/lib/lti/session";
import { LTI_MESSAGE_DEEP_LINKING, LTI_MESSAGE_SUBMISSION_REVIEW } from "@/lib/lti/claims";

const ISSUER = "https://school.brightspace.com";
const ORG = "org-1";

function session(partial: Partial<LtiLaunchSession>): LtiLaunchSession {
  return {
    launchId: "l1",
    platformId: "p1",
    organizationId: ORG,
    issuer: ISSUER,
    clientId: "cid",
    sub: "user-9",
    identity: `lti:${ISSUER}:user-9`,
    displayName: "Ada",
    email: "ada@school.edu",
    instructor: false,
    contextId: "c1",
    deploymentId: "d1",
    resourceLinkId: "rl",
    flowToken: "flow-tok",
    flowKind: "verification",
    ...partial,
  };
}

describe("LTI activity results routing", () => {
  it("sends instructors to the results view and learners to the protocol", () => {
    expect(ltiResourceLinkRedirectPath(session({ instructor: true }))).toBe(
      "/lti/results/flow-tok",
    );
    expect(ltiResourceLinkRedirectPath(session({ instructor: false }))).toBe(
      "/a/flow-tok?lti=1",
    );
    expect(ltiResourceLinkRedirectPath(session({ instructor: true, flowToken: "" }))).toBeNull();
    expect(ltiInstructorResultsPath("flow-tok")).toBe("/lti/results/flow-tok");
    expect(signedReviewerResultsPath("flow-tok")).toBe("/results/flow-tok");
    expect(hostedResultsPersonPath("flow-tok", "cand_9", "lti")).toBe(
      "/lti/results/flow-tok/people/cand_9",
    );
    expect(hostedResultsPersonPath("flow-tok", "cand_9", "signed")).toBe(
      "/results/flow-tok/people/cand_9",
    );
    expect(ltiLearnerPreviewPath("flow-tok")).toBe("/a/flow-tok?lti=1");
    expect(protocolPublicPathForSession(session({ instructor: true }))).toBe("/a/flow-tok");
  });

  it("treats administrator instructor flags the same as course staff", () => {
    expect(ltiResourceLinkRedirectPath(session({ instructor: true, sub: "admin-1" }))).toContain(
      "/lti/results/",
    );
  });

  it("sends Moodle Grade / Canvas LMS submission review to the class view, not the learner canvas", () => {
    expect(
      ltiResourceLinkRedirectPath(
        session({ instructor: false, messageType: LTI_MESSAGE_SUBMISSION_REVIEW }),
      ),
    ).toBe("/lti/results/flow-tok");
    expect(
      ltiResourceLinkRedirectPath(session({ instructor: true, messageType: LTI_MESSAGE_SUBMISSION_REVIEW })),
    ).toBe("/lti/results/flow-tok");
  });

  it("never redirects LTI launch to a knowledge-region screen", () => {
    expect(ltiPostLaunchPath(session({ instructor: true, messageType: LTI_MESSAGE_DEEP_LINKING }))).toBe(
      "/lti/deep-link",
    );
    expect(ltiPostLaunchPath(session({ instructor: true, flowToken: "" }))).toBe("/lti/deep-link");
    expect(ltiPostLaunchPath(session({ instructor: false, flowToken: "" }))).toBeNull();
    expect(JSON.stringify(ltiPostLaunchPath(session({ instructor: true })))).not.toContain("/regions");
    expect(JSON.stringify(ltiPostLaunchPath(session({ instructor: false })))).not.toContain("/regions");
  });
});

describe("LTI activity results shaping", () => {
  it("picks nearest cluster by lowest L2 and uses the nearest flag when present", () => {
    expect(
      nearestClusterIdFromDistances([
        { cluster_id: "b", l2: 0.4 },
        { cluster_id: "a", l2: 0.2 },
        { cluster_id: "c", l2: 0.9 },
      ]),
    ).toBe("a");
    expect(
      nearestClusterIdFromDistances([
        { cluster_id: "b", l2: 0.4, nearest: true },
        { cluster_id: "a", l2: 0.1, nearest: false },
      ]),
    ).toBe("b");
    expect(nearestClusterIdFromDistances([])).toBeNull();
  });

  it("normalizes radius so 0 sits at the center and the view max sits at the rim", () => {
    expect(normalizeUnsysRadius(0, 2)).toBe(0);
    expect(normalizeUnsysRadius(2, 2)).toBe(1);
    expect(normalizeUnsysRadius(1, 2)).toBe(0.5);
    expect(normalizeUnsysRadius(null, 2)).toBe(0.5);
    expect(normalizeUnsysRadius(1, 0)).toBe(0);
  });

  it("scopes learners to the launching platform org and issuer", () => {
    expect(
      isOrgScopedLtiLearner({
        identity: `lti:${ISSUER}:ada`,
        issuer: ISSUER,
        organizationId: ORG,
      }),
    ).toBe(true);
    expect(
      isOrgScopedLtiLearner({
        identity: `lti:${ISSUER}:ada`,
        issuer: ISSUER,
        organizationId: ORG,
        sessionOrganizationId: "other-org",
      }),
    ).toBe(false);
    expect(
      isOrgScopedLtiLearner({
        identity: `lti:https://other.school:ada`,
        issuer: ISSUER,
        organizationId: ORG,
      }),
    ).toBe(false);
    expect(
      isOrgScopedLtiLearner({
        identity: "typed-name",
        issuer: ISSUER,
        organizationId: ORG,
      }),
    ).toBe(false);
    expect(
      isOrgScopedLtiLearner({
        identity: `lti:${ISSUER}:staff`,
        issuer: ISSUER,
        organizationId: ORG,
        instructorIdentities: [`lti:${ISSUER}:staff`],
      }),
    ).toBe(false);
  });

  it("uses roster name or email, otherwise the LMS user id", () => {
    expect(
      learnerDisplayLabel({
        identity: `lti:${ISSUER}:ada`,
        issuer: ISSUER,
        rosterName: "Ada Lovelace",
      }),
    ).toBe("Ada Lovelace");
    expect(
      learnerDisplayLabel({
        identity: `lti:${ISSUER}:bev`,
        issuer: ISSUER,
        rosterEmail: "bev@school.edu",
      }),
    ).toBe("bev@school.edu");
    expect(
      learnerDisplayLabel({
        identity: `lti:${ISSUER}:cam`,
        issuer: ISSUER,
      }),
    ).toBe("cam");
  });

  it("aggregates one row per learner and drops other-org sessions", () => {
    const rows = presentLtiActivityLearners({
      issuer: ISSUER,
      organizationId: ORG,
      identities: [`lti:${ISSUER}:ada`, `lti:${ISSUER}:staff`],
      instructorIdentities: [`lti:${ISSUER}:staff`],
      rosterNames: { [`lti:${ISSUER}:ada`]: "Ada" },
      clusters: [
        { id: "c-exploit", strategyName: "Exploit-heavy", sampleCount: 12 },
        { id: "c-balanced", strategyName: "Balanced", sampleCount: 12 },
      ],
      sessions: [
        {
          id: "s1",
          identity: `lti:${ISSUER}:ada`,
          organizationId: ORG,
          createdAt: "2026-11-01T00:00:00.000Z",
          startedAt: "2026-11-01T00:01:00.000Z",
          endedAt: "2026-11-01T00:20:00.000Z",
        },
        {
          id: "s2",
          identity: `lti:${ISSUER}:ada`,
          organizationId: ORG,
          createdAt: "2026-11-04T00:00:00.000Z",
          startedAt: null,
          endedAt: null,
        },
        {
          id: "s-other",
          identity: `lti:${ISSUER}:zoe`,
          organizationId: "other-org",
          createdAt: "2026-11-04T00:00:00.000Z",
          startedAt: null,
          endedAt: null,
        },
      ],
      observations: [
        {
          id: "e1",
          identity: `lti:${ISSUER}:ada`,
          createdAt: "2026-11-01T00:20:00.000Z",
          unsysDistance: 1.2,
          nearestClusterId: "c-balanced",
        },
        {
          id: "e2",
          identity: `lti:${ISSUER}:ada`,
          createdAt: "2026-11-04T00:10:00.000Z",
          unsysDistance: 0.4,
          nearestClusterId: "c-exploit",
        },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.displayName).toBe("Ada");
    expect(rows[0]?.sessionCount).toBe(2);
    expect(rows[0]?.latestDistance).toBe(0.4);
    expect(rows[0]?.averageDistance).toBeCloseTo(0.8);
    expect(rows[0]?.nearestClusterName).toBe("Exploit-heavy");
    expect(rows[0]?.lastActivityAt).toBe("2026-11-04T00:10:00.000Z");
  });

  it("places later distances farther from center in the nearest cluster sector", () => {
    const clusters = [
      { id: "c-exploit", strategyName: "Exploit-heavy", sampleCount: 12 },
      { id: "c-balanced", strategyName: "Balanced", sampleCount: 12 },
    ];
    const learners = presentLtiActivityLearners({
      issuer: ISSUER,
      organizationId: ORG,
      identities: [`lti:${ISSUER}:near`, `lti:${ISSUER}:far`],
      clusters,
      sessions: [],
      observations: [
        {
          id: "n",
          identity: `lti:${ISSUER}:near`,
          createdAt: "2026-11-01T00:00:00.000Z",
          unsysDistance: 0.2,
          nearestClusterId: "c-exploit",
        },
        {
          id: "f",
          identity: `lti:${ISSUER}:far`,
          createdAt: "2026-11-01T00:00:00.000Z",
          unsysDistance: 2,
          nearestClusterId: "c-exploit",
        },
      ],
    });
    const layout = placeLtiClusterWheel({
      clusters,
      learners,
      map: { cx: 180, cy: 180, radius: 160 },
    });
    expect(layout.sections).toHaveLength(2);
    const exploit = layout.sections[0]!;
    const near = layout.marks.find((mark) => mark.identity.endsWith(":near"))!;
    const far = layout.marks.find((mark) => mark.identity.endsWith(":far"))!;
    expect(near.clusterId).toBe("c-exploit");
    expect(far.clusterId).toBe("c-exploit");
    expect(near.angle).toBeGreaterThanOrEqual(exploit.startAngle);
    expect(near.angle).toBeLessThan(exploit.endAngle);
    expect(far.radius).toBeGreaterThan(near.radius);
    expect(near.angle).not.toBe(far.angle);
    expect(distanceHistogram([0.2, 2], 4).reduce((sum, bin) => sum + bin.count, 0)).toBe(2);
    const withoutCluster = placeLtiClusterWheel({
      clusters,
      learners: [
        ...learners,
        {
          identity: `lti:${ISSUER}:none`,
          lmsUserId: "none",
          displayName: "None",
          sessionCount: 1,
          latestDistance: null,
          averageDistance: null,
          nearestClusterId: null,
          nearestClusterName: null,
          lastActivityAt: null,
        },
      ],
    });
    expect(withoutCluster.marks.some((mark) => mark.identity.endsWith(":none"))).toBe(false);
  });
});

describe("LTI activity results copy", () => {
  it("keeps LMS copy free of banned product words", () => {
    const html =
      renderToStaticMarkup(createElement(LtiActivityResultsView, { model: sampleLtiActivityResults() })) +
      renderToStaticMarkup(
        createElement(LtiActivityResultsView, {
          model: emptyWheelLtiActivityResults(),
          initialTab: "learners",
        }),
      ) +
      renderToStaticMarkup(createElement(LtiActivityResultsForbidden));
    expect(html).toContain("Uncertain Systems");
    expect(html).toContain("Preview as a learner");
    expect(html).toContain("Three readings");
    expect(html).toContain("data-hosted-results-chrome");
    expect(html).toContain('data-hosted-results-view-link="Group"');
    expect(html).toContain("data-three-readings");
    expect(html).toContain("data-three-readings-class");
    expect(html).not.toContain("data-three-readings-open-person");
    expect(html).toContain("data-hosted-results-open-person");
    expect(html).toContain("/lti/results/sample-token/people/ada");
    expect(html).not.toContain("Engine:");
    expect(html).not.toContain("data-three-readings-class-summary");
    expect(html).toContain("Reference");
    expect(html).toContain("Distance to the reference embeddings");
    expect(html).toContain("Uncertainty reduction");
    expect(html).toContain("Skills");
    expect(html).toContain("AI use");
    expect(html).not.toMatch(/reference solutions/i);
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(/\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i);
    expect(readFileSync(join(__dirname, "../../app/layout.tsx"), "utf8")).not.toMatch(/openlesson/i);
  });

  it("shows command submissions below the class overview when traces exist", () => {
    const html = renderToStaticMarkup(
      createElement(LtiActivityResultsView, {
        model: {
          ...sampleLtiActivityResults(),
          commandInvocations: [
            {
              seq: 1,
              invocation_id: "inv-1",
              participant_id: "lti:https://school.example:ada",
              actor_label: "Ada Lovelace",
              command: "submit_estimate",
              command_label: "Submit estimate",
              status: "ok",
              server_time: "2026-12-01T14:00:00.000Z",
              duration_ms: 12,
              inputs: [{ id: "p", label: "p", value: 0.5 }],
              output: null,
            },
          ],
        },
      }),
    );
    expect(html).toContain("data-lti-command-review");
    expect(html).toContain("Command submissions");
    expect(html).toContain("Ada Lovelace");
    expect(html).toContain("Submit estimate");
  });
});
