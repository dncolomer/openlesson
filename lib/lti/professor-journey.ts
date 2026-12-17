/**
 * Professor journey inside Moodle and Canvas LMS. Same LTI 1.3 stack for both.
 * Knowledge-region screens are not part of this path.
 */

export type ProfessorJourneyStep = {
  id: string;
  title: string;
  body: string;
};

export const PROFESSOR_JOURNEY_STEPS: readonly ProfessorJourneyStep[] = [
  {
    id: "add-activity",
    title: "Add activity",
    body: "In Moodle or Canvas LMS, add Uncertain Systems. That opens this page.",
  },
  {
    id: "pick-or-create",
    title: "Pick or create a catalog problem",
    body: "Choose a ready problem, or write a new one. You may solve it once on the canvas as a reference. If you skip that, Uncertain Systems generates one.",
  },
  {
    id: "get-ready",
    title: "Get the problem ready",
    body: "After you add it to the course, Uncertain Systems prepares the reference, the uncertainty tree, and a small labelled set.",
  },
  {
    id: "tree",
    title: "Read-only uncertainty tree",
    body: "You can view the tree. You cannot build or edit it.",
  },
  {
    id: "students",
    title: "Students work on the canvas",
    body: "Students open the activity from the course and work on the canvas.",
  },
  {
    id: "class-view",
    title: "Group view",
    body: "Open the activity again for three readings: Reference (distance to the reference embeddings and Uncertainty reduction), Skills, and AI use.",
  },
];

export const PROFESSOR_JOURNEY_INTRO =
  "Uncertain Systems is for group activities on a canvas. Moodle and Canvas LMS use the same steps.";
