import { emptyLtiActivityCohort, distanceHistogram, type LtiActivityResultsModel } from "@/lib/lti/activity-results";
import { ROOKMERE_CLASS_DRIFT_SERIES } from "@/lib/demo/rookmere-class-drift";

export function sampleLtiActivityResults(): LtiActivityResultsModel {
  const learners = [
    {
      identity: "lti:https://school.example:ada",
      lmsUserId: "ada",
      displayName: "Ada Lovelace",
      sessionCount: 2,
      latestDistance: 0.42,
      averageDistance: 0.61,
      nearestClusterId: "c-exploit",
      nearestClusterName: "Exploit-heavy",
      lastActivityAt: "2026-11-30T18:04:00.000Z",
      distanceResult: {
        problem_id: "limits",
        model: "flowcfg-v2.2-learned-d96",
        model_version: null,
        distances: [
          {
            reference_id: "ref-professor",
            reference_source: "professor",
            distance: 0.42,
            cosine_similarity: 0.58,
            l2_distance: 0.92,
          },
        ],
        average: { distance: 0.42, cosine_similarity: 0.58, l2_distance: 0.92 },
        uncertainty_tree: {
          distance: 0.61,
          excess: 1.22,
          steps: 2,
          sequence: ["root", "leaf"],
          cheapest_step_frac: 0.7,
          unique_frac: 1,
        },
      },
    },
    {
      identity: "lti:https://school.example:bev",
      lmsUserId: "bev",
      displayName: "bev@school.edu",
      sessionCount: 1,
      latestDistance: 1.84,
      averageDistance: 1.84,
      nearestClusterId: "c-balanced",
      nearestClusterName: "Balanced",
      lastActivityAt: "2026-12-01T09:12:00.000Z",
      distanceResult: {
        problem_id: "limits",
        model: "flowcfg-v2.2-learned-d96",
        model_version: null,
        distances: [
          {
            reference_id: "ref-generated",
            reference_source: "generated",
            distance: 1.84,
            cosine_similarity: null,
            l2_distance: null,
          },
        ],
        average: { distance: 1.84, cosine_similarity: null, l2_distance: null },
        uncertainty_tree: null,
      },
    },
    {
      identity: "lti:https://school.example:cam",
      lmsUserId: "cam",
      displayName: "cam",
      sessionCount: 3,
      latestDistance: 0.11,
      averageDistance: 0.28,
      nearestClusterId: "c-explore",
      nearestClusterName: "Explore-heavy",
      lastActivityAt: "2026-12-01T14:40:00.000Z",
    },
    {
      identity: "lti:https://school.example:deb",
      lmsUserId: "deb",
      displayName: "Deb",
      sessionCount: 1,
      latestDistance: null,
      averageDistance: null,
      nearestClusterId: null,
      nearestClusterName: null,
      lastActivityAt: "2026-11-29T16:00:00.000Z",
    },
  ];
  return {
    protocolName: "Limits and continuity",
    previewHref: "/v/sample-token?lti=1",
    learners,
    clusters: [
      { id: "c-exploit", strategyName: "Exploit-heavy", sampleCount: 12 },
      { id: "c-balanced", strategyName: "Balanced", sampleCount: 12 },
      { id: "c-explore", strategyName: "Explore-heavy", sampleCount: 12 },
    ],
    histogram: distanceHistogram(learners.map((row) => row.latestDistance)),
    cohort: {
      ...emptyLtiActivityCohort(),
      learnerCount: learners.length,
      dataState: "ready",
      classDrift: ROOKMERE_CLASS_DRIFT_SERIES,
      classDriftSource: "observed",
    },
    learnerSessions: {
      "lti:https://school.example:ada": [
        {
          id: "s1",
          createdAt: "2026-11-01T00:00:00.000Z",
          startedAt: "2026-11-01T00:01:00.000Z",
          endedAt: "2026-11-01T00:20:00.000Z",
        },
        {
          id: "s2",
          createdAt: "2026-11-04T00:00:00.000Z",
          startedAt: "2026-11-04T00:01:00.000Z",
          endedAt: null,
        },
      ],
    },
    learnerTimelines: {
      "lti:https://school.example:ada": [
        { at: "2026-11-01T00:20:00.000Z", unsysDistance: 0.8, nearestClusterId: "c-balanced" },
        { at: "2026-11-04T00:10:00.000Z", unsysDistance: 0.42, nearestClusterId: "c-exploit" },
      ],
    },
  };
}

export function emptyWheelLtiActivityResults(): LtiActivityResultsModel {
  const base = sampleLtiActivityResults();
  return {
    ...base,
    clusters: [],
    learners: base.learners.map((row) => ({
      ...row,
      nearestClusterId: null,
      nearestClusterName: null,
    })),
  };
}
