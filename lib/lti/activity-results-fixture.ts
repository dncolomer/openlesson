import { emptyLtiActivityCohort, distanceHistogram, type LtiActivityResultsModel } from "@/lib/lti/activity-results";
import { insufficientSkillsModel, readySkillsModel } from "@/lib/readings/v4-axes";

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
      taxonomies: [
        { id: "solo", types: [{ id: "relational", score: 0.8, confidence: 0.7, uncertain: false }] },
        { id: "bloom", types: [{ id: "analyse", score: 0.7, confidence: 0.6, uncertain: false }] },
        { id: "dok", types: [{ id: "strategic_thinking", score: 0.6, confidence: 0.5, uncertain: false }] },
        { id: "dreyfus", types: [{ id: "competent", score: 0.55, confidence: 0.5, uncertain: false }] },
      ],
      aiUseTaxonomies: [
        { id: "content", types: [{ id: "operate", score: 0.7, confidence: 0.6, uncertain: false }] },
        { id: "agency", types: [{ id: "mid", score: 0.6, confidence: 0.5, uncertain: false }] },
        { id: "critique", types: [{ id: "verify", score: 0.5, confidence: 0.5, uncertain: false }] },
      ],
      skillsModel: insufficientSkillsModel(2),
      mentalModelMaturity: {
        value: 0.75,
        value_band: "coherent" as const,
        confidence: 0.7,
        inconclusive: false,
        definition: "Unified coherent model",
      },
      referenceProximity: { cosine_similarity: 0.58, distance: 0.42 },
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
      taxonomies: [
        { id: "solo", types: [{ id: "multistructural", score: 0.7, confidence: 0.6, uncertain: false }] },
        { id: "bloom", types: [{ id: "apply", score: 0.65, confidence: 0.6, uncertain: false }] },
        { id: "dok", types: [{ id: "skills_and_concepts", score: 0.6, confidence: 0.5, uncertain: false }] },
        { id: "dreyfus", types: [{ id: "advanced_beginner", score: 0.5, confidence: 0.5, uncertain: false }] },
      ],
      aiUseTaxonomies: [
        { id: "content", types: [{ id: "outsource", score: 0.7, confidence: 0.6, uncertain: false }] },
        { id: "agency", types: [{ id: "pre", score: 0.6, confidence: 0.5, uncertain: false }] },
        { id: "critique", types: [{ id: "skim", score: 0.55, confidence: 0.5, uncertain: false }] },
      ],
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
      taxonomies: [
        { id: "solo", types: [{ id: "relational", score: 0.82, confidence: 0.8, uncertain: false }] },
        { id: "bloom", types: [{ id: "evaluate", score: 0.7, confidence: 0.68, uncertain: false }] },
        { id: "dok", types: [{ id: "strategic_thinking", score: 0.66, confidence: 0.6, uncertain: false }] },
        { id: "dreyfus", types: [{ id: "proficient", score: 0.61, confidence: 0.58, uncertain: false }] },
      ],
      skillsModel: readySkillsModel(3, [
        { id: "solo", types: [{ id: "relational", score: 0.82, confidence: 0.8, uncertain: false }] },
        { id: "bloom", types: [{ id: "evaluate", score: 0.7, confidence: 0.68, uncertain: false }] },
        { id: "dok", types: [{ id: "strategic_thinking", score: 0.66, confidence: 0.6, uncertain: false }] },
        { id: "dreyfus", types: [{ id: "proficient", score: 0.61, confidence: 0.58, uncertain: false }] },
      ]),
      mentalModelMaturity: {
        value: 0.82,
        value_band: "coherent" as const,
        confidence: 0.8,
        inconclusive: false,
        definition: "Unified coherent model",
      },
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
    publicToken: "sample-token",
    resultsBasePath: "/lti/results/sample-token",
    door: "lti",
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
