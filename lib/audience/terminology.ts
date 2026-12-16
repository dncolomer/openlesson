export const PRODUCT_AUDIENCES = ["lti", "signed"] as const;
export type ProductAudience = (typeof PRODUCT_AUDIENCES)[number];

export function parseProductAudience(value: unknown): ProductAudience {
  return value === "signed" ? "signed" : "lti";
}

export type ProductTerms = {
  author: string;
  user: string;
  users: string;
  reviewer: string;
  overviewTitle: string;
  overviewNavLabel: string;
  addActivity: string;
  addActivityError: string;
  addActivityDone: string;
  editorIntro: string;
  reuseHint: string;
  prepareCanvasHint: string;
  whatUsersSolve: string;
  instructionsForUsers: string;
  challengeRequired: string;
  giveStartingPoint: string;
  comparisonHint: string;
  addSimulatedGroup: string;
  simulatedGroupHint: string;
  groupSize: string;
  referenceHint: string;
  referenceAfterAdd: string;
  classMapTitle: string;
  classMapBody: string;
  classMapEmpty: string;
  simulatedGroup: string;
  realUsers: string;
  userTools: string;
  userToolsHeading: string;
  userInput: string;
  userInputHint: string;
  userInputNone: string;
  powerToolsHint: string;
  boardKicker: string;
  referenceKicker: string;
  canvasNeedCodeTitle: string;
  canvasNeedCodeBody: string;
  resultsForbiddenTitle: string;
  resultsForbiddenBody: string;
  previewAsUser: string;
  learnersTab: string;
  driftTab: string;
  pathsTab: string;
  mapTab: string;
  learnersEyebrow: string;
  noUsersYet: string;
  userColumn: string;
  userIdLabel: string;
  wheelShowsUsers: string;
  howWorkDevelops: string;
  howWorkDevelopsHint: string;
  commandReviewHeading: string;
  selectedUser: string;
  overviewEmpty: string;
  overviewLow: string;
  driftIllustration: string;
  cohortKpi: string;
  weekCountLine: (weeks: number, runs: number) => string;
  driftOverTerm: string;
  driftBandCaption: string;
  exploreDrift: string;
  courseWeek: string;
  whereGroupDiverges: string;
  trackedPaths: (count: number) => string;
  pathsButton: string;
  individualPaths: string;
  individualPathsHint: string;
  filterUsers: string;
  selectedUserLabel: string;
  noMatchingUsers: string;
  driftWhoHeading: string;
  driftCountLine: (people: number, weeks: number, flagged: number, percentile: number, recovered: number) => string;
  driftAria: string;
  classMedian: string;
  approachesGrouped: string;
  distanceFromTrajectory: string;
  pathDistanceHint: string;
  noUserObservations: string;
  pathOnTrack: string;
  pathDrifting: string;
  pathFarOff: string;
};

const LTI: ProductTerms = {
  author: "instructor",
  user: "student",
  users: "students",
  reviewer: "instructor",
  overviewTitle: "Class overview",
  overviewNavLabel: "Class overview views",
  addActivity: "Add to course",
  addActivityError: "Could not add this to the course",
  addActivityDone: "The course window will finish adding the activity.",
  editorIntro:
    "Pick a public catalog task (coming soon), reuse one of your existing activities, prepare the canvas, or create a new one below. Students open it from this course item.",
  reuseHint: "Opens a compact list. Use Select on a row to add it to the course.",
  prepareCanvasHint:
    "Lay out a starting board. Students begin from this board. Title and instructions stay below.",
  whatUsersSolve: "What students solve",
  instructionsForUsers: "Instructions for students",
  challengeRequired: "Write what students solve, or prepare a starting board.",
  giveStartingPoint: "Give your class a starting point",
  comparisonHint:
    "Add a simulated class first so you have labelled paths to compare with. Recording a reference solution is optional after that. Both write to this activity's one class map.",
  addSimulatedGroup: "Add a simulated class",
  simulatedGroupHint:
    "This helps you when assessing the group or individual students: you can compare them with simulated students. Simulated students are always labelled and never mixed into real results.",
  groupSize: "Class size",
  referenceHint: "Your path becomes the reference line in Class drift and learner paths.",
  referenceAfterAdd:
    "Draw your solution on a full-page canvas in another tab. Completing a run after you add it to the course stores the line used in Class drift.",
  classMapTitle: "Class map",
  classMapBody:
    "This activity has one class map. It is created when you add the activity to the course. Simulated class, AI use, and your reference solution all land on that same map.",
  classMapEmpty:
    "You'll see data here as students start working through the activity. You can also add a simulated class and your reference solution to see them here alongside your students.",
  simulatedGroup: "Simulated class",
  realUsers: "Real students",
  userTools: "Student tools",
  userToolsHeading: "What can students use while they work?",
  userInput: "Student input",
  userInputHint:
    "The default is None: students just work on the canvas. Switch on optional ways to hand something in.",
  userInputNone: "Students just work on the canvas.",
  powerToolsHint: "These tools use AI on the board, on the spot, to help the student break things down.",
  boardKicker: "Students start from this board. Use the existing canvas tools.",
  referenceKicker: "Your path becomes the reference line in Class drift and learner paths.",
  canvasNeedCodeTitle: "Open this from your course link",
  canvasNeedCodeBody:
    "This protocol is started with a study code from the university. It does not ask you to type a name.",
  resultsForbiddenTitle: "Course staff only",
  resultsForbiddenBody: "Results for this activity are available to instructors and administrators.",
  previewAsUser: "Preview as a learner",
  learnersTab: "Learners",
  driftTab: "Class drift",
  pathsTab: "Learner paths",
  mapTab: "Class map",
  learnersEyebrow: "Learners",
  noUsersYet: "No learners from this LMS have opened the activity yet.",
  userColumn: "Learner",
  userIdLabel: "LMS id",
  wheelShowsUsers: "The table and distance distribution still show learner results.",
  howWorkDevelops: "How the work develops",
  howWorkDevelopsHint:
    "Aligned to SOLO, Bloom, Webb DOK, and Dreyfus. Open learner paths to follow the work over time.",
  commandReviewHeading: "What learners entered — not scored",
  selectedUser: "Selected learner",
  overviewEmpty:
    "No learner observations yet for this activity. The class overview fills in as people complete sessions.",
  overviewLow:
    "Too few learners to chart class drift. With one or two people, distances over time still appear on each learner's path.",
  driftIllustration:
    "The class-drift chart is an illustration for this Rookmere demo. It is not stored with the course. Real learner rows are on the Learners tab.",
  cohortKpi: "Class cohort",
  weekCountLine: (weeks, runs) => `${weeks} course weeks · ${runs} traced runs`,
  driftOverTerm: "Class drift over the term",
  driftBandCaption: "Weekly distance from the class trajectory (10th–90th percentile band)",
  exploreDrift: "Explore Class drift",
  courseWeek: "Course week",
  whereGroupDiverges: "Where the class diverges & individual paths",
  trackedPaths: (count) =>
    `Inspect ${count} tracked learner ${count === 1 ? "path" : "paths"} over time or open the interactive region map.`,
  pathsButton: "Learner paths",
  individualPaths: "Individual learner paths over time",
  individualPathsHint:
    "Track distance to the uncertainty reference, how the work develops, and how the learner used AI across observations.",
  filterUsers: "Filter learners…",
  selectedUserLabel: "Selected learner",
  noMatchingUsers: "No matching learners.",
  driftWhoHeading: "Who is drifting away from the class, and since when",
  driftCountLine: (people, weeks, flagged, percentile, recovered) =>
    `${people} learners · ${weeks} weeks · ${flagged} sustained above ${percentile}th · ${recovered} recovered`,
  driftAria: "Class drift: weekly distance from the class trajectory",
  classMedian: "Class median trajectory",
  approachesGrouped: "How the work develops against known taxonomies",
  distanceFromTrajectory: "Distance from the class trajectory",
  pathDistanceHint:
    "Distance to the professor's uncertainty reference and how the learner used AI at each observation",
  noUserObservations: "No learner observations are available in this region.",
  pathOnTrack: "On track. This work sits on the class's typical path.",
  pathDrifting: "Drifting. This work sits a little off the class's typical path.",
  pathFarOff: "Well off the class path. This work sits far from the class's typical path.",
};

const SIGNED: ProductTerms = {
  author: "author",
  user: "user",
  users: "users",
  reviewer: "reviewer",
  overviewTitle: "Group overview",
  overviewNavLabel: "Group overview views",
  addActivity: "Add activity",
  addActivityError: "Could not add this activity",
  addActivityDone: "The window that opened this will finish adding the activity.",
  editorIntro:
    "Pick a public catalog task (coming soon), reuse one of your existing activities, prepare the canvas, or create a new one below. Users open it from this item.",
  reuseHint: "Opens a compact list. Use Select on a row to add it.",
  prepareCanvasHint:
    "Lay out a starting board. Users begin from this board. Title and instructions stay below.",
  whatUsersSolve: "What users solve",
  instructionsForUsers: "Instructions for users",
  challengeRequired: "Write what users solve, or prepare a starting board.",
  giveStartingPoint: "Give the group a starting point",
  comparisonHint:
    "Add a simulated group first so you have labelled paths to compare with. Recording a reference solution is optional after that. Both write to this activity's one group map.",
  addSimulatedGroup: "Add a simulated group",
  simulatedGroupHint:
    "This helps you when assessing the group or individual users: you can compare them with simulated users. Simulated users are always labelled and never mixed into real results.",
  groupSize: "Group size",
  referenceHint: "Your path becomes the reference line in Group drift and user paths.",
  referenceAfterAdd:
    "Draw your solution on a full-page canvas in another tab. Completing a run after you add the activity stores the line used in Group drift.",
  classMapTitle: "Group map",
  classMapBody:
    "This activity has one group map. It is created when you add the activity. Simulated group, AI use, and your reference solution all appear on that same map.",
  classMapEmpty:
    "You'll see data here as users start working through the activity. You can also add a simulated group and your reference solution to see them here alongside your users.",
  simulatedGroup: "Simulated group",
  realUsers: "Real users",
  userTools: "User tools",
  userToolsHeading: "What can users use while they work?",
  userInput: "User input",
  userInputHint:
    "The default is None: users just work on the canvas. Switch on optional ways to hand something in.",
  userInputNone: "Users just work on the canvas.",
  powerToolsHint: "These tools use AI on the board, on the spot, to help the user break things down.",
  boardKicker: "Users start from this board. Use the existing canvas tools.",
  referenceKicker: "Your path becomes the reference line in Group drift and user paths.",
  canvasNeedCodeTitle: "Open this from your launch link",
  canvasNeedCodeBody:
    "This protocol is started with a bound identity. It does not ask you to type a name.",
  resultsForbiddenTitle: "Reviewers only",
  resultsForbiddenBody: "Results for this activity are available to authors and reviewers.",
  previewAsUser: "Preview as a user",
  learnersTab: "Users",
  driftTab: "Group drift",
  pathsTab: "User paths",
  mapTab: "Group map",
  learnersEyebrow: "Users",
  noUsersYet: "No users have opened the activity yet.",
  userColumn: "User",
  userIdLabel: "User id",
  wheelShowsUsers: "The table and distance distribution still show user results.",
  howWorkDevelops: "How the work develops",
  howWorkDevelopsHint:
    "Aligned to SOLO, Bloom, Webb DOK, and Dreyfus. Open user paths to follow the work over time.",
  commandReviewHeading: "What users entered — not scored",
  selectedUser: "Selected user",
  overviewEmpty:
    "No user observations yet for this activity. The group overview fills in as people complete sessions.",
  overviewLow:
    "Too few users to chart group drift. With one or two people, distances over time still appear on each user's path.",
  driftIllustration:
    "The group-drift chart is an illustration for this demo. It is not stored with the activity. Real user rows are on the Users tab.",
  cohortKpi: "Group",
  weekCountLine: (weeks, runs) => `${weeks} weeks · ${runs} traced runs`,
  driftOverTerm: "Group drift over time",
  driftBandCaption: "Weekly distance from the typical path (10th–90th percentile band)",
  exploreDrift: "Explore group drift",
  courseWeek: "Week",
  whereGroupDiverges: "Where the group diverges & individual paths",
  trackedPaths: (count) =>
    `Inspect ${count} tracked user ${count === 1 ? "path" : "paths"} over time or open the interactive region map.`,
  pathsButton: "User paths",
  individualPaths: "Individual user paths over time",
  individualPathsHint:
    "Track distance to the uncertainty reference, how the work develops, and how the user used AI across observations.",
  filterUsers: "Filter users…",
  selectedUserLabel: "Selected user",
  noMatchingUsers: "No matching users.",
  driftWhoHeading: "Who is drifting away from the typical path, and since when",
  driftCountLine: (people, weeks, flagged, percentile, recovered) =>
    `${people} users · ${weeks} weeks · ${flagged} sustained above ${percentile}th · ${recovered} recovered`,
  driftAria: "Group drift: weekly distance from the typical path",
  classMedian: "Group median trajectory",
  approachesGrouped: "How the work develops against known taxonomies",
  distanceFromTrajectory: "Distance from the typical path",
  pathDistanceHint:
    "Distance to the author's uncertainty reference and how the user used AI at each observation",
  noUserObservations: "No user observations are available in this region.",
  pathOnTrack: "On track. This work sits on the typical path.",
  pathDrifting: "Drifting. This work sits a little off the typical path.",
  pathFarOff: "Well off the typical path. This work sits far from the typical path.",
};

const BY_AUDIENCE: Record<ProductAudience, ProductTerms> = {
  lti: LTI,
  signed: SIGNED,
};

export function termsFor(audience: ProductAudience | null | undefined): ProductTerms {
  return BY_AUDIENCE[parseProductAudience(audience)];
}

export function teacherTabLabel(
  audience: ProductAudience | null | undefined,
  id: "overview" | "learners" | "drift" | "approaches" | "ai_use" | "paths" | "map",
): string {
  const t = termsFor(audience);
  if (id === "overview") return "Overview";
  if (id === "learners") return t.learnersTab;
  if (id === "drift") return t.driftTab;
  if (id === "approaches") return t.howWorkDevelops;
  if (id === "ai_use") return "AI use";
  if (id === "paths") return t.pathsTab;
  return t.mapTab;
}
