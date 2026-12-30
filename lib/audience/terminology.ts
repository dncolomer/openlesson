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
  editActivity: string;
  saveActivity: string;
  saveActivityError: string;
  editorIntro: string;
  editorEditIntro: string;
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
  exerciseTimeLimit: string;
  exerciseTimeLimitHint: string;
  referenceTimeLimit: string;
  activityReadyTitle: string;
  activityReadyBody: string;
  participantLinkLabel: string;
  participantLinkHint: string;
  manageLinkLabel: string;
  manageLinkHint: string;
  embedLabel: string;
  embedHint: string;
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
  addActivityDone:
    "The course window will finish adding the activity. Uncertain Systems then gets the problem ready. Students work on the canvas. Open the activity later for the class view.",
  editActivity: "Edit activity",
  saveActivity: "Save changes",
  saveActivityError: "Could not save this activity",
  editorIntro:
    "Pick a ready catalog problem, or create a new one. You may solve it once on the canvas. After you add it, Uncertain Systems gets the problem ready. Students work on the canvas. Open the activity later for the class view.",
  editorEditIntro:
    "Change the task text, time, tools, starting board, or reference. Saving updates this activity. People who already completed it keep the revision they ran.",
  reuseHint: "Opens a compact list. Use Select on a row to add it to the course.",
  prepareCanvasHint:
    "Optional starting board. Students begin from this board if you draw one.",
  whatUsersSolve: "What students solve",
  instructionsForUsers: "Instructions for students",
  challengeRequired: "Write what students solve, or add a starting board.",
  giveStartingPoint: "Reference solve",
  comparisonHint:
    "Solve once on the canvas if you want your own reference. If you skip it, Uncertain Systems generates one. Then it gets the problem ready.",
  addSimulatedGroup: "Add a simulated class",
  simulatedGroupHint:
    "Simulated students are always labelled and never mixed into real results. They sit on the same class view: Reference Proximity, Mental Model Maturity, AI use, and Skills Model.",
  groupSize: "Class size",
  referenceHint:
    "Solve once on the canvas. That work becomes the reference. If you skip it, Uncertain Systems generates one.",
  referenceAfterAdd:
    "Draw your solution on the canvas in another tab before you add the activity.",
  classMapTitle: "Class view",
  classMapBody:
    "After students work on the canvas, open this activity from the course. You will see four readings: Reference Proximity, Mental Model Maturity, AI use, and Skills Model.",
  classMapEmpty:
    "The class view fills in as students work. Record an optional reference on the canvas if you want one.",
  simulatedGroup: "Simulated class",
  realUsers: "Real students",
  userTools: "Student tools",
  userToolsHeading: "What can students use while they work?",
  userInput: "Student input",
  userInputHint:
    "Answer box is on by default. Students type the result on the Submit tab. Pick None if they should only work on the canvas.",
  userInputNone: "Students just work on the canvas.",
  powerToolsHint: "These tools use AI on the board, on the spot, to help the student break things down.",
  exerciseTimeLimit: "Time for students",
  exerciseTimeLimitHint: "How long students have on the canvas when they open this activity.",
  referenceTimeLimit: "Time limit for your reference solve (optional)",
  activityReadyTitle: "Thank you. This activity is ready.",
  activityReadyBody:
    "Share the participant link so students can solve it. Open the class view to see incoming work for this activity.",
  participantLinkLabel: "Student link",
  participantLinkHint: "Send this link to students so they can open and solve the problem.",
  manageLinkLabel: "Class view",
  manageLinkHint: "Open this to see incoming work and manage this activity.",
  embedLabel: "Embed for students",
  embedHint: "Paste this snippet wherever you want the student canvas to appear.",
  boardKicker: "Students start from this board. Use the existing canvas tools.",
  referenceKicker: "Your canvas work becomes the reference.",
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
  howWorkDevelops: "Skills",
  howWorkDevelopsHint: "The Skills reading for the class.",
  commandReviewHeading: "What learners entered",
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
    "Track Reference Proximity, Mental Model Maturity, AI use, and Skills Model across observations.",
  filterUsers: "Filter learners…",
  selectedUserLabel: "Selected learner",
  noMatchingUsers: "No matching learners.",
  driftWhoHeading: "Who is drifting away from the class, and since when",
  driftCountLine: (people, weeks, flagged, percentile, recovered) =>
    `${people} learners · ${weeks} weeks · ${flagged} sustained above ${percentile}th · ${recovered} recovered`,
  driftAria: "Class drift: weekly distance from the class trajectory",
  classMedian: "Class median trajectory",
  approachesGrouped: "Skills",
  distanceFromTrajectory: "Distance from the class trajectory",
  pathDistanceHint:
    "Reference Proximity, Mental Model Maturity, AI use, and Skills Model at each observation",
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
  addActivityDone:
    "The window that opened this will finish adding the activity. Uncertain Systems then gets the problem ready. Users work on the canvas. Open the activity later for the group view.",
  editActivity: "Edit activity",
  saveActivity: "Save changes",
  saveActivityError: "Could not save this activity",
  editorIntro:
    "Pick a ready catalog problem, or create a new one. You may solve it once on the canvas. After you add it, Uncertain Systems gets the problem ready. Users work on the canvas. Open the activity later for the group view.",
  editorEditIntro:
    "Change the task text, time, tools, starting board, or reference. Saving updates this activity. People who already completed it keep the revision they ran.",
  reuseHint: "Opens a compact list. Use Select on a row to add it.",
  prepareCanvasHint:
    "Optional starting board. Users begin from this board if you draw one.",
  whatUsersSolve: "What users solve",
  instructionsForUsers: "Instructions for users",
  challengeRequired: "Write what users solve, or add a starting board.",
  giveStartingPoint: "Reference solve",
  comparisonHint:
    "Solve once on the canvas if you want your own reference. If you skip it, Uncertain Systems generates one. Then it gets the problem ready.",
  addSimulatedGroup: "Add a simulated group",
  simulatedGroupHint:
    "Simulated users are always labelled and never mixed into real results. They sit on the same group view: Reference Proximity, Mental Model Maturity, AI use, and Skills Model.",
  groupSize: "Group size",
  referenceHint:
    "Solve once on the canvas. That work becomes the reference. If you skip it, Uncertain Systems generates one.",
  referenceAfterAdd:
    "Draw your solution on the canvas in another tab before you add the activity.",
  classMapTitle: "Group view",
  classMapBody:
    "After users work on the canvas, open this activity. You will see four readings: Reference Proximity, Mental Model Maturity, AI use, and Skills Model.",
  classMapEmpty:
    "The group view fills in as users work. Record an optional reference on the canvas if you want one.",
  simulatedGroup: "Simulated group",
  realUsers: "Real users",
  userTools: "User tools",
  userToolsHeading: "What can users use while they work?",
  userInput: "User input",
  userInputHint:
    "Answer box is on by default. Users type the result on the Submit tab. Pick None if they should only work on the canvas.",
  userInputNone: "Users just work on the canvas.",
  powerToolsHint: "These tools use AI on the board, on the spot, to help the user break things down.",
  exerciseTimeLimit: "Time for users",
  exerciseTimeLimitHint: "How long users have on the canvas when they open this activity.",
  referenceTimeLimit: "Time limit for your reference solve (optional)",
  activityReadyTitle: "Thank you. This activity is ready.",
  activityReadyBody:
    "Share the participant link so users can solve it. Open the group view to see incoming work for this activity.",
  participantLinkLabel: "Participant link",
  participantLinkHint: "Send this link so people can open and solve the problem.",
  manageLinkLabel: "Group view",
  manageLinkHint: "Open this to see incoming work and manage this activity.",
  embedLabel: "Embed for participants",
  embedHint: "Paste this snippet wherever you want the participant canvas to appear.",
  boardKicker: "Users start from this board. Use the existing canvas tools.",
  referenceKicker: "Your canvas work becomes the reference.",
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
  howWorkDevelops: "Skills",
  howWorkDevelopsHint: "The Skills reading for the group.",
  commandReviewHeading: "What users entered",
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
    "Track Reference Proximity, Mental Model Maturity, AI use, and Skills Model across observations.",
  filterUsers: "Filter users…",
  selectedUserLabel: "Selected user",
  noMatchingUsers: "No matching users.",
  driftWhoHeading: "Who is drifting away from the typical path, and since when",
  driftCountLine: (people, weeks, flagged, percentile, recovered) =>
    `${people} users · ${weeks} weeks · ${flagged} sustained above ${percentile}th · ${recovered} recovered`,
  driftAria: "Group drift: weekly distance from the typical path",
  classMedian: "Group median trajectory",
  approachesGrouped: "Skills",
  distanceFromTrajectory: "Distance from the typical path",
  pathDistanceHint:
    "Reference Proximity, Mental Model Maturity, AI use, and Skills Model at each observation",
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
