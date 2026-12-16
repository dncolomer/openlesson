import {
  DISCOVERY_CTA_LABEL,
  EMBEDDINGS_API_PATH,
  ENTERPRISE_SETUP_MAILTO,
  GITHUB_REPO_HREF,
  HARNESS_PRICING_PATH,
  USE_CASES_PATH,
} from "@/lib/marketing/paths";
import {
  PROFESSORS_DECK_SLIDES,
  type UseCaseDeckSlide,
} from "@/lib/marketing/professors-deck";
import type { ThesisDeepLink } from "@/lib/science/hub";

export { USE_CASES_PATH };

export type UseCaseDetail = {
  readonly label: string;
  readonly body: string;
};

export const ASSESSMENT_DECK_VIDEO_ID = "C7OJUvi8FXE" as const;
export const ASSESSMENT_DECK_VIDEO_HREF = `https://youtu.be/${ASSESSMENT_DECK_VIDEO_ID}` as const;
export const ASSESSMENT_DECK_VIDEO_EMBED_URL =
  `https://www.youtube-nocookie.com/embed/${ASSESSMENT_DECK_VIDEO_ID}` as const;

export const LEARNER_SIMULATION_HREF = `${EMBEDDINGS_API_PATH}#learner-simulation` as const;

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
  readonly thumbnailSrc?: string;
  readonly caseStudyPdf?: string;
  readonly deckPdf?: string;
  readonly deckSlides?: readonly UseCaseDeckSlide[];
  readonly details: readonly UseCaseDetail[];
};

export const EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID = "TzzSiCeejUs" as const;
export const EMBEDDINGS_PROOF_OF_WORK_VIDEO_HREF =
  `https://youtu.be/${EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID}` as const;
export const EMBEDDINGS_PROOF_OF_WORK_VIDEO_EMBED_URL =
  `https://www.youtube-nocookie.com/embed/${EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID}` as const;

export const FEATURED_USE_CASE: UseCaseVideoItem = {
  id: "embeddings-proof-of-work",
  eyebrow: "THE MAP",
  directoryLabel: "Embeddings for proof of work",
  hint: "3 min demo",
  title: "What are embeddings for proof of work?",
  summary:
    "The idea at the heart of the Uncertain Systems map, explained with dots. Words, films and a student's proof of work on the canvas all become points on one map.",
  videoId: EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID,
  videoEmbedUrl: EMBEDDINGS_PROOF_OF_WORK_VIDEO_EMBED_URL,
  videoWatchUrl: EMBEDDINGS_PROOF_OF_WORK_VIDEO_HREF,
  videoTitle: "What are embeddings for proof of work?",
  thumbnailSrc: "/use-cases/embeddings-proof-of-work-thumb.png",
  deckPdf: "/use-cases/embeddings-proof-of-work-deck.pdf",
  details: [],
};

export const PROFESSORS_VALUE_STREAMS_VIDEO_ID = "ZngvgNzFNPY" as const;
export const PROFESSORS_VALUE_STREAMS_VIDEO_HREF =
  `https://youtu.be/${PROFESSORS_VALUE_STREAMS_VIDEO_ID}` as const;
export const PROFESSORS_VALUE_STREAMS_VIDEO_EMBED_URL =
  `https://www.youtube-nocookie.com/embed/${PROFESSORS_VALUE_STREAMS_VIDEO_ID}` as const;

export const FEATURED_PROFESSORS_USE_CASE: UseCaseVideoItem = {
  id: "professors-value-streams",
  eyebrow: "FOR PROFESSORS",
  directoryLabel: "Three readings for professors",
  hint: "walkthrough",
  title: "Three Ways to See How Your Students Work",
  summary:
    "One proof-of-work catalog, read three ways: the reference model (how far a student's work sits from a reference solution path), how the work develops, and how the learner used AI.",
  videoId: PROFESSORS_VALUE_STREAMS_VIDEO_ID,
  videoEmbedUrl: PROFESSORS_VALUE_STREAMS_VIDEO_EMBED_URL,
  videoWatchUrl: PROFESSORS_VALUE_STREAMS_VIDEO_HREF,
  videoTitle: "Three Ways to See How Your Students Work",
  thumbnailSrc: "/use-cases/professors-value-streams-thumb.jpg",
  deckPdf: "/use-cases/professors-value-streams-deck.pdf",
  deckSlides: PROFESSORS_DECK_SLIDES,
  details: [],
};

export const FEATURED_USE_CASES: readonly UseCaseVideoItem[] = [
  FEATURED_PROFESSORS_USE_CASE,
  FEATURED_USE_CASE,
];

function pdfsForUseCase(id: string): { readonly caseStudyPdf: string; readonly deckPdf: string } {
  return {
    caseStudyPdf: `/use-cases/${id}-case-study.pdf`,
    deckPdf: `/use-cases/${id}-deck.pdf`,
  };
}

export const USE_CASES_COPY = {
  eyebrow: "USE CASES",
  title: "See how Uncertain Systems works in practice",
  lead: [
    "For professors there are three use cases, all built on the same proof-of-work catalog: distance to your uncertainty reference, how the work develops, and how the learner used AI. The walkthroughs below show those readings in courses, schools, academies, hiring, and tutors.",
    "Uncertain Systems is open source and runs on your own stack. It sits beside your existing assessment, interview, or tutoring flow so you can see how people work through a problem, not just what they hand in.",
  ],
  directoryEyebrow: "ON THIS PAGE",
  directoryTitle: "Seven walkthroughs.",
  directoryLead: "Pick a demo, then read how it fits.",
  closeEyebrow: "NEXT STEP",
  closeTitle: "Try it on one problem from your course, interview loop, or tutor",
  closeBody:
    "Uncertain Systems is open source and can run on your own stack. Bring one real problem and we can walk through how it fits alongside what you already use.",
  closeCta: DISCOVERY_CTA_LABEL,
  closeHref: ENTERPRISE_SETUP_MAILTO,
  featuredLabel: "Featured",
  caseStudyPdfLabel: "Sample case study (PDF)",
  deckPdfLabel: "Slide deck (PDF)",
  downloadPdfLabel: "Download PDF",
  professorsDeckLabel: "Three ways to see how your students work slides",
  links: [
    { href: HARNESS_PRICING_PATH, label: "Pricing" },
    { href: EMBEDDINGS_API_PATH, label: "Proof-of-Work Embeddings API" },
    { href: LEARNER_SIMULATION_HREF, label: "Learner Simulation" },
    { href: GITHUB_REPO_HREF, label: "GitHub" },
  ],
} as const;

export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export const USE_CASES: readonly UseCaseVideoItem[] = [
  {
    id: "university-education",
    eyebrow: "UNIVERSITY AND EDUCATION",
    directoryLabel: "University & education",
    hint: "4 min demo",
    title: "University courses and large cohorts",
    summary: "For lecturers, teaching assistants, and course teams running problem-based courses.",
    videoId: "NUGECx5YwJ8",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/NUGECx5YwJ8",
    videoWatchUrl: "https://youtu.be/NUGECx5YwJ8",
    videoTitle: "Uncertain Systems university and education demo",
    thumbnailSrc: "/use-cases/university-education-thumb.jpg",
    ...pdfsForUseCase("university-education"),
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
    id: "university-class-as-a-whole",
    eyebrow: "UNIVERSITY AND EDUCATION",
    directoryLabel: "Class as a whole",
    hint: "3 min demo",
    title: "The class as a whole: a Rookmere University demo",
    summary:
      "How a university sees the class as a whole: distance to the professor's uncertainty reference, how the work develops, how learners used AI, and what past cohorts say. All data is fictional.",
    videoId: "VyBY-hVe0_A",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/VyBY-hVe0_A",
    videoWatchUrl: "https://youtu.be/VyBY-hVe0_A",
    videoTitle: "The class as a whole: a Rookmere University demo",
    thumbnailSrc: "/use-cases/class-view-thumb.jpg",
    caseStudyPdf: pdfsForUseCase("university-education").caseStudyPdf,
    deckPdf: "/use-cases/class-view-deck.pdf",
    details: [
      {
        label: "The problem",
        body: "In a large cohort you can see individual submissions and still miss how the class as a whole is moving: distance to your uncertainty reference, how the work is developing, and how learners used AI.",
      },
      {
        label: "What the student does",
        body: "Each student opens a course problem in Uncertain Systems and works through it step by step on a shared canvas, writing, drawing, and talking through their reasoning as they go.",
      },
      {
        label: "What the teacher sees",
        body: "Afterwards, you can see distance to the reference, how the work develops, how learners used AI, and what past cohorts say. The walkthrough uses fictional data.",
      },
      {
        label: "How it fits",
        body: "It sits alongside your existing lectures, assignments, and LMS instead of replacing them. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
  {
    id: "schools-k12",
    eyebrow: "SCHOOLS AND K-12",
    directoryLabel: "Schools & K-12",
    hint: "2 min demo",
    title: "Uncertain Systems for younger students: a K-12 demo",
    summary:
      "How Uncertain Systems works with younger students, in a maths lesson at Fernhollow Primary: the teacher lays out an open canvas, the student shares 12 counters among 3 friends, and the teacher sees where the class is. Fernhollow Primary is a made-up school.",
    videoId: "4N3k54n9GzU",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/4N3k54n9GzU",
    videoWatchUrl: "https://youtu.be/4N3k54n9GzU",
    videoTitle: "Uncertain Systems for younger students: a K-12 demo",
    thumbnailSrc: "/use-cases/k12-thumb.jpg",
    deckPdf: "/use-cases/k12-deck.pdf",
    details: [
      {
        label: "The problem",
        body: "A worksheet shows the answer, not how a child got there. And many young students can't use a mouse and keyboard yet.",
      },
      {
        label: "What the student does",
        body: "The student opens the lesson on an open canvas the teacher laid out in advance, the way you'd get a digital whiteboard ready, with no programming. They share 12 counters among 3 friends, and can use one I'm stuck command to get a short hint.",
      },
      {
        label: "What the teacher sees",
        body: "Afterwards, the teacher can see how each student worked through the problem, in a simple proof-of-work catalog made for K-12, and an optional teacher view shows where the class is on the breakdown tree the teacher set.",
      },
      {
        label: "How it fits",
        body: "It sits alongside your existing lessons and school systems instead of replacing them. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
  {
    id: "lms-academy",
    eyebrow: "LMS AND PRIVATE ACADEMIES",
    directoryLabel: "Online academies & LMS",
    hint: "4 min walkthrough",
    title: "Online academies and LMS courses",
    summary: "For course teams running programmes in an LMS or a private academy.",
    videoId: ASSESSMENT_DECK_VIDEO_ID,
    videoEmbedUrl: ASSESSMENT_DECK_VIDEO_EMBED_URL,
    videoWatchUrl: ASSESSMENT_DECK_VIDEO_HREF,
    videoTitle: "The Assessment Deck",
    thumbnailSrc: "/use-cases/lms-academy-thumb.jpg",
    ...pdfsForUseCase("lms-academy"),
    details: [
      {
        label: "The problem",
        body: "In an online course you often only see the final submission, not how a learner worked through the problem. Watching every session yourself does not scale across a large group.",
      },
      {
        label: "What the learner does",
        body: "The learner opens a course problem in Uncertain Systems and works through it step by step on a shared canvas, writing, drawing, and talking through their reasoning as they go.",
      },
      {
        label: "What the team sees",
        body: "Afterwards, you can see how a learner approached the problem and where they got stuck. Across a cohort, aggregated metrics and outliers surface who needs attention first.",
      },
      {
        label: "How it fits",
        body: "It sits alongside your existing LMS or academy instead of replacing it. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
  {
    id: "technical-hiring",
    eyebrow: "HIRING AND TECHNICAL INTERVIEWS",
    directoryLabel: "Hiring & interviews",
    hint: "4 min demo",
    title: "Technical interviews and take-home problems",
    summary:
      "For engineering managers, hiring teams, and technical interviewers reviewing real problem-solving work.",
    videoId: "yGQ2m7vo-Aw",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/yGQ2m7vo-Aw",
    videoWatchUrl: "https://youtu.be/yGQ2m7vo-Aw",
    videoTitle: "Uncertain Systems hiring and technical interview demo",
    thumbnailSrc: "/use-cases/technical-hiring-thumb.jpg",
    ...pdfsForUseCase("technical-hiring"),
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
  {
    id: "ai-tutors",
    eyebrow: "AI TUTORS",
    directoryLabel: "AI tutors",
    hint: "3 min demo",
    title: "AI tutors and learning apps",
    summary:
      "For teams building AI tutors who want to see whether learners actually understand, not just that they got an answer.",
    videoId: "SQ5m_l2a-48",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/SQ5m_l2a-48",
    videoWatchUrl: "https://youtu.be/SQ5m_l2a-48",
    videoTitle: "Uncertain Systems for AI Tutors | Demo",
    thumbnailSrc: "/use-cases/ai-tutors-thumb.jpg",
    ...pdfsForUseCase("ai-tutors"),
    details: [
      {
        label: "The problem",
        body: "An AI tutor can guide a learner to the right final answer without knowing whether they actually understood the steps. Checking transcripts by hand does not work across a large group of learners.",
      },
      {
        label: "What the learner does",
        body: "The tutor embeds the verification flow inside a lesson. The learner works through a problem on the canvas, writing, drawing, and talking through their reasoning step by step.",
      },
      {
        label: "What the tutor and team see",
        body: "The tutor and product team get back how the learner worked through the problem, where they got stuck, and what they revised. Across a cohort, aggregated metrics and outliers show which learners need another pass.",
      },
      {
        label: "How it fits",
        body: "It embeds directly into your existing AI tutor or learning app instead of replacing it. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
  {
    id: "ai-use",
    eyebrow: "AI USE",
    directoryLabel: "AI use",
    hint: "3 min demo",
    title: "How Close Is This Process to a Pure AI Run?",
    summary:
      "For institutions that want context on how someone worked, not just a yes-or-no AI detection result.",
    videoId: "s_tr6fDSH_k",
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/s_tr6fDSH_k",
    videoWatchUrl: "https://youtu.be/s_tr6fDSH_k",
    videoTitle: "Uncertain Systems AI use demo",
    thumbnailSrc: "/use-cases/ai-use-thumb.jpg",
    ...pdfsForUseCase("ai-use"),
    details: [
      {
        label: "The problem",
        body: "AI use is not the same as breaking the rules, and a yes-or-no detector says little about how someone actually worked through a problem. Different institutions have different policies, and a binary result does not help them apply their own standards.",
      },
      {
        label: "What the learner does",
        body: "The learner works through a problem in Uncertain Systems, writing, drawing, and talking through their reasoning step by step on the shared canvas.",
      },
      {
        label: "What the team sees",
        body: "See how a learner used AI on the same proof-of-work catalog, for example full outsourcing, a recall helper, or an operational helper. Each institution decides what matters under its own policy.",
      },
      {
        label: "How it fits",
        body: "It sits alongside your existing assessment or review flow instead of replacing it. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
] as const;

export const USE_CASES_DIRECTORY: readonly ThesisDeepLink[] = [
  ...FEATURED_USE_CASES.map((item) => ({
    href: `#${item.id}`,
    label: item.directoryLabel,
    hint: item.hint,
  })),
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
    ...FEATURED_USE_CASES.flatMap((item) => [
      item.eyebrow,
      item.directoryLabel,
      item.title,
      item.summary,
      item.videoTitle,
      ...(item.deckSlides ?? []).map((slide) => slide.alt),
    ]),
    USE_CASES_COPY.featuredLabel,
    USE_CASES_COPY.downloadPdfLabel,
    USE_CASES_COPY.professorsDeckLabel,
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
    USE_CASES_COPY.caseStudyPdfLabel,
    USE_CASES_COPY.deckPdfLabel,
    ...USE_CASES_COPY.links.map((link) => link.label),
  ].join("\n");
}
