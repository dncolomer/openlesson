import {
  DISCOVERY_CTA_LABEL,
  EMBEDDINGS_API_PATH,
  ENTERPRISE_SETUP_MAILTO,
  GITHUB_REPO_HREF,
  HARNESS_PRICING_PATH,
  USE_CASES_PATH,
} from "@/lib/marketing/paths";
import type { ThesisDeepLink } from "@/lib/science/hub";

export { USE_CASES_PATH };

export type UseCaseDetail = {
  readonly label: string;
  readonly body: string;
};

export type UseCaseVideoItem = {
  readonly id: string;
  readonly eyebrow: string;
  readonly directoryLabel: string;
  readonly hint: string;
  readonly title: string;
  readonly summary: string;
  readonly videoId: string;
  readonly videoEmbedUrl: string;
  readonly videoWatchUrl: string;
  readonly videoTitle: string;
  readonly details: readonly UseCaseDetail[];
};

export const USE_CASES_COPY = {
  eyebrow: "USE CASES",
  title: "See how Uncertain Systems works in practice",
  lead: [
    "Two short walkthroughs, about five minutes each. One for university courses, one for technical hiring.",
    "Uncertain Systems is open source and runs on your own stack. It sits beside your existing assessment or interview process so you can see how people work through a problem, not just what they hand in.",
  ],
  directoryEyebrow: "ON THIS PAGE",
  directoryTitle: "Two walkthroughs.",
  directoryLead: "Watch a demo, then read how it fits.",
  closeEyebrow: "NEXT STEP",
  closeTitle: "Try it on one problem from your course or interview loop",
  closeBody:
    "Uncertain Systems is open source and can run on your own stack. Bring one real problem and we can walk through how it fits alongside what you already use.",
  closeCta: DISCOVERY_CTA_LABEL,
  closeHref: ENTERPRISE_SETUP_MAILTO,
  links: [
    { href: HARNESS_PRICING_PATH, label: "Pricing" },
    { href: EMBEDDINGS_API_PATH, label: "Proof-of-Work Embeddings API" },
    { href: GITHUB_REPO_HREF, label: "GitHub" },
  ],
} as const;

export const USE_CASES: readonly UseCaseVideoItem[] = [
  {
    id: "university-education",
    eyebrow: "UNIVERSITY AND EDUCATION",
    directoryLabel: "University & education",
    hint: "5 min demo",
    title: "University courses and large cohorts",
    summary: "For lecturers, teaching assistants, and course teams running problem-based courses.",
    videoId: "GbkkbBN7wUU",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/GbkkbBN7wUU",
    videoWatchUrl: "https://youtu.be/GbkkbBN7wUU",
    videoTitle: "Uncertain Systems university and education demo",
    details: [
      {
        label: "The problem",
        body: "In most courses you only see the final submission, not how a student worked through the problem. Sitting beside every student in a whiteboard or oral session takes more teaching time than a large cohort allows.",
      },
      {
        label: "What the student does",
        body: "The student opens a course problem in Uncertain Systems and works through it step by step on a shared canvas, writing, drawing, and talking through their reasoning as they go.",
      },
      {
        label: "What the teacher sees",
        body: "Afterwards, you can see how a student approached the problem and where they got stuck. Across a large cohort, aggregated metrics and outliers surface which students need attention first.",
      },
      {
        label: "How it fits",
        body: "It sits alongside your existing lectures, assignments, and LMS instead of replacing them. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
  {
    id: "technical-hiring",
    eyebrow: "HIRING AND TECHNICAL INTERVIEWS",
    directoryLabel: "Hiring & interviews",
    hint: "5 min demo",
    title: "Technical interviews and take-home problems",
    summary:
      "For engineering managers, hiring teams, and technical interviewers reviewing real problem-solving work.",
    videoId: "sO3iM_2-FD8",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/sO3iM_2-FD8",
    videoWatchUrl: "https://youtu.be/sO3iM_2-FD8",
    videoTitle: "Uncertain Systems hiring and technical interview demo",
    details: [
      {
        label: "The problem",
        body: "A take-home submission shows the final result, not how a candidate reasoned through trade-offs or revised an approach. Running live whiteboard interviews for every applicant costs a lot of engineering time.",
      },
      {
        label: "What the candidate does",
        body: "The candidate works through a realistic technical problem in Uncertain Systems, sketching their approach, explaining assumptions, and adjusting their solution as they work.",
      },
      {
        label: "What the interviewer sees",
        body: "Afterwards, reviewers see how the candidate worked through the problem rather than just the final output. Across a large group of applicants, aggregated metrics and outliers highlight who needs a closer look.",
      },
      {
        label: "How it fits",
        body: "It plugs into your existing hiring loop between initial screening and live conversations instead of replacing interviews. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
] as const;

export const USE_CASES_DIRECTORY: readonly ThesisDeepLink[] = [
  ...USE_CASES.map((item) => ({
    href: `#${item.id}`,
    label: item.directoryLabel,
    hint: item.hint,
  })),
  { href: "#start", label: "Discuss your use case", hint: "Next step" },
];

export function getUseCasesCopyText(): string {
  return [
    USE_CASES_COPY.eyebrow,
    USE_CASES_COPY.title,
    ...USE_CASES_COPY.lead,
    ...USE_CASES.flatMap((item) => [
      item.eyebrow,
      item.directoryLabel,
      item.title,
      item.summary,
      item.videoTitle,
      ...item.details.flatMap((detail) => [detail.label, detail.body]),
    ]),
    USE_CASES_COPY.closeEyebrow,
    USE_CASES_COPY.closeTitle,
    USE_CASES_COPY.closeBody,
    USE_CASES_COPY.closeCta,
  ].join("\n");
}
