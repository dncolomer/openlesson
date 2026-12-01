import { distanceHistogram, type LtiActivityResultsModel } from "@/lib/lti/activity-results";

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
