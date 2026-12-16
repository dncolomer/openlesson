import {
  DISCOVERY_CTA_LABEL,
  EMBEDDINGS_API_PATH,
  ENTERPRISE_SETUP_MAILTO,
  GITHUB_REPO_HREF,
  HARNESS_PRICING_PATH,
  USE_CASES_PATH,
} from "@/lib/marketing/paths";
import type { UseCaseDeckSlide } from "@/lib/marketing/professors-deck";
import type { ThesisDeepLink } from "@/lib/science/hub";

export { USE_CASES_PATH };

export type UseCaseDetail = {
  readonly label: string;
  readonly body: string;
};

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
  readonly onePagerPdf?: string;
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

export const ACADEMIC_TEACHING_VIDEO_ID = "8LKqELaOdVY" as const;
export const RECRUITMENT_HIRING_VIDEO_ID = "Up46UDUKrE8" as const;
export const K12_SCHOOLS_VIDEO_ID = "ZYWTiouhXcU" as const;

function youtubeItem(videoId: string) {
  return {
    videoId,
    videoEmbedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    videoWatchUrl: `https://youtu.be/${videoId}`,
  } as const;
}

export const FEATURED_USE_CASE: UseCaseVideoItem = {
  id: "embeddings-proof-of-work",
  eyebrow: "THE MAP",
  directoryLabel: "Embeddings for proof of work",
  hint: "3 min demo",
  title: "What are embeddings for proof of work?",
  summary:
    "The idea at the heart of the Uncertain Systems map, explained with dots. Words, films and a student's proof of work on the canvas all become points on one map.",
  ...youtubeItem(EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID),
  videoTitle: "What are embeddings for proof of work?",
  thumbnailSrc: "/use-cases/embeddings-proof-of-work-thumb.png",
  deckPdf: "/use-cases/embeddings-proof-of-work-deck.pdf",
  details: [],
};

export const FEATURED_USE_CASES: readonly UseCaseVideoItem[] = [FEATURED_USE_CASE];

export const USE_CASES_COPY = {
  eyebrow: "USE CASES",
  title: "See how Uncertain Systems works in practice",
  lead: [
    "Start with the embeddings intro, then pick the walkthrough that matches your setting: academic and teaching, recruitment and hiring, or K-12 schools.",
    "Uncertain Systems is open source and runs on your own stack. It sits beside your existing course, interview, or lesson so you can see how people work through a problem, not just what they hand in.",
  ],
  directoryEyebrow: "ON THIS PAGE",
  directoryTitle: "One intro, three use cases.",
  directoryLead: "Pick a demo, then read how it fits.",
  closeEyebrow: "NEXT STEP",
  closeTitle: "Try it on one problem from your course, interview loop, or tutor",
  closeBody:
    "Uncertain Systems is open source and can run on your own stack. Bring one real problem and we can walk through how it fits alongside what you already use.",
  closeCta: DISCOVERY_CTA_LABEL,
  closeHref: ENTERPRISE_SETUP_MAILTO,
  featuredLabel: "Featured",
  onePagerPdfLabel: "One-pager (PDF)",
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
    id: "academic-teaching",
    eyebrow: "ACADEMIC AND TEACHING",
    directoryLabel: "Academic & teaching",
    hint: "demo",
    title: "Academic & Teaching",
    summary:
      "For universities, online academies, LMS courses, and AI tutors that want to see how students work through a problem.",
    ...youtubeItem(ACADEMIC_TEACHING_VIDEO_ID),
    videoTitle: "See How Your Students Reason, Not Just the Final Answer",
    onePagerPdf: "/use-cases/uncertain-systems-academic-one-pager.pdf",
    deckPdf: "/use-cases/uncertain-systems-academic-deck.pdf",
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
        body: "Afterwards, you can see how students reasoned, where they got stuck, and how the cohort moved, not just the final answer.",
      },
      {
        label: "How it fits",
        body: "It sits alongside your existing lectures, assignments, LMS, academy, or tutor instead of replacing them. Uncertain Systems is open source and can run on your own stack.",
      },
    ],
  },
  {
    id: "recruitment-hiring",
    eyebrow: "RECRUITMENT AND HIRING",
    directoryLabel: "Recruitment & hiring",
    hint: "demo",
    title: "Recruitment & Hiring",
    summary: "For technical interviews and take-home assessments, before the live conversation.",
    ...youtubeItem(RECRUITMENT_HIRING_VIDEO_ID),
    videoTitle: "See How Candidates Reason Before the Interview",
    onePagerPdf: "/use-cases/uncertain-systems-recruitment-one-pager.pdf",
    deckPdf: "/use-cases/uncertain-systems-recruitment-deck.pdf",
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
    id: "k12-schools",
    eyebrow: "K-12 SCHOOLS",
    directoryLabel: "K-12 schools",
    hint: "demo",
    title: "K-12 Schools",
    summary:
      "For younger students, with a simplified canvas and catalogs co-designed with the school.",
    ...youtubeItem(K12_SCHOOLS_VIDEO_ID),
    videoTitle: "See How Young Students Got the Answer on the Canvas",
    onePagerPdf: "/use-cases/uncertain-systems-k12-one-pager.pdf",
    deckPdf: "/use-cases/uncertain-systems-k12-deck.pdf",
    details: [
      {
        label: "The problem",
        body: "A worksheet shows the answer, not how a child got there. And many young students can't use a mouse and keyboard yet.",
      },
      {
        label: "What the student does",
        body: "The student works on a simplified canvas the teacher laid out in advance, the way you'd get a digital whiteboard ready, with no programming.",
      },
      {
        label: "What the teacher sees",
        body: "Afterwards, the teacher can see how young students got the answer on the canvas, and where the class is.",
      },
      {
        label: "How it fits",
        body: "It sits alongside your existing lessons and school systems instead of replacing them. Uncertain Systems is open source and can run on your own stack.",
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
    USE_CASES_COPY.onePagerPdfLabel,
    USE_CASES_COPY.caseStudyPdfLabel,
    USE_CASES_COPY.deckPdfLabel,
    ...USE_CASES_COPY.links.map((link) => link.label),
  ].join("\n");
}
