/**
 * Public science hub at /science.
 * Visitor strings in this file are an FEP public surface: do not say "map".
 */

import { LEARNING_MODEL_PUBLIC_LABEL } from "@/lib/learning-model";

export const SCIENCE_HUB_PATH = "/science" as const;
export const SCIENCE_WHY_PATH = "/science#why" as const;
export const SCIENCE_FEP_PATH = "/science#science-free-energy" as const;
export const SCIENCE_UNSYS_PATH = "/science#science-unsys-model" as const;
export const SCIENCE_EMBEDDING_PATH = "/science#science-embedding" as const;
export const SCIENCE_TOMOGRAPHY_PATH = "/science#science-free-energy" as const;
export const SCIENCE_ENHANCEMENT_PATH = "/science" as const;
export const SCIENCE_SYMBIOSIS_PATH = "/science" as const;
export const SCIENCE_HORIZON_PATH = "/science" as const;
export const SCIENCE_REFERENCES_PATH = "/science" as const;

export const SCIENCE_HUB_COPY = {
  eyebrowScience: "SCIENCE",
  title: "Science",
  description:
    "Why answers are no longer enough, the Free Energy Principle, our uncertainty model, and why embedding space is useful for proof-of-work analysis.",
  lead: [
    "Universities and employers can't trust answers anymore because AI writes them. We show how a person reasons through a real problem, with or without AI in the loop, so they can grade and hire with confidence.",
    "A finished answer can be generated. Understanding has to be shown as work: what someone asks, revises, and checks. That is why this page exists. The rest is the science that makes that work readable.",
  ],
  workspaceCta: "Verification protocols",
  workspaceHref: "/verify-protocols",
  directoryEyebrow: "ON THIS PAGE",
  directoryTitle: "Jump to a section.",
  directoryLead:
    "The Free Energy Principle, our uncertainty model, and why embedding space is useful for proof of work.",
  whyEyebrow: "WHY",
  whyTitle: "Why this matters",
  whyP1:
    "Universities and employers can't trust answers anymore because AI writes them. We show how a person reasons through a real problem, with or without AI in the loop, so they can grade and hire with confidence.",
  whyP2:
    "A finished answer can be generated. Understanding has to be shown as work: what someone asks, revises, and checks. That is why this page exists. The rest is the science that makes that work readable.",
  fepImageSrc: "/science/proof-of-work.webp",
  fepImageAlt:
    "Pitch work canvas: spoken questions, canvas revisions, and checks projected onto hidden states.",
  unsysEyebrow: "UNCERTAINTY MODEL",
  unsysTitle: "Our uncertainty model",
  unsysKicker: "Hidden states, state factors, priced edges",
  unsysImageSrc: "/science/uncertainty-model.webp",
  /** Web-optimized 1920×1080 (16:9) of the Bayes disease-test figure. Slot uses aspect-video + object-contain. */
  unsysImageAlt:
    "Our uncertainty model, shown as a Bayes disease-test example: a central problem with explored, set-aside, and unexplored paths.",
  unsysP1:
    "Our uncertainty model is the reference the system uses to read behaviour. Actions on the canvas and transcribed speech are projected onto its hidden states; each step is travel along a priced edge.",
  unsysP2:
    "Uncertain Systems generates the uncertainty tree from the reference. Professors can view it. They cannot build or edit it.",
  unsysCallout:
    "No LLM-as-judge: behaviour is read against an explicit model you can inspect.",
  unsysP3:
    "LLM grading is unreliable and hard to explain. An explicit model is easier to explain and audit.",
  embeddingEyebrow: "EMBEDDING SPACE",
  embeddingTitle: "Why embedding space",
  embeddingKicker: "Proof of work, four class-level readings",
  embeddingImageSrc: "/science/embedding-space.webp",
  embeddingImageAlt:
    "Pitch figure: class-level proof-of-work embeddings in a knowledge region, with distance to the reference embeddings.",
  embeddingP1:
    "Proof of work is embedded so similar ways of reasoning sit near each other. A knowledge region holds that work around a topic you care about, ready for four professor readings of the same catalog.",
  embeddingP2:
    "Professors then use four class-level readings of the proof-of-work embeddings catalog: Reference Proximity (distance to the reference embeddings and uncertainty reduction), Mental Model Maturity, Skills, and AI use. Distance is measured in the embedding; the figure is a 2D projection of it.",
  embeddingCallout:
    "That is why embedding space is useful for proof-of-work analysis: a trail of work becomes something you can compare and follow.",
} as const;

export function scienceHubLeadText(
  copy: typeof SCIENCE_HUB_COPY = SCIENCE_HUB_COPY,
): string {
  return copy.lead.join("\n");
}

export type ThesisDeepLink = {
  href: string;
  label: string;
  hint: string;
};

export const SCIENCE_HUB_DIRECTORY: readonly ThesisDeepLink[] = [
  { href: "#science-free-energy", label: "Free Energy Principle", hint: "Reducing uncertainty" },
  { href: "#science-unsys-model", label: LEARNING_MODEL_PUBLIC_LABEL, hint: "How behaviour is read" },
  { href: "#science-embedding", label: "Embedding space", hint: "Proof-of-work analysis" },
];

export const HARNESS_THESIS_LINKS: readonly ThesisDeepLink[] = [
  { href: SCIENCE_FEP_PATH, label: "Free Energy Principle", hint: "Reducing uncertainty" },
  { href: SCIENCE_UNSYS_PATH, label: LEARNING_MODEL_PUBLIC_LABEL, hint: "Hidden states, actions, policy" },
  { href: SCIENCE_EMBEDDING_PATH, label: "Embedding space", hint: "Proof-of-work analysis" },
];

export const VERIFICATION_THESIS_LINKS: readonly ThesisDeepLink[] = [
  { href: SCIENCE_FEP_PATH, label: "Free Energy Principle", hint: "Reducing uncertainty" },
  { href: SCIENCE_UNSYS_PATH, label: LEARNING_MODEL_PUBLIC_LABEL, hint: "Hidden states, actions, policy" },
  { href: SCIENCE_EMBEDDING_PATH, label: "Embedding space", hint: "Proof-of-work analysis" },
];

export const MAPPING_THESIS_LINKS: readonly ThesisDeepLink[] = [
  { href: SCIENCE_FEP_PATH, label: "Free Energy Principle", hint: "Learning is reducing uncertainty" },
  { href: SCIENCE_UNSYS_PATH, label: LEARNING_MODEL_PUBLIC_LABEL, hint: "A generative model you can act on" },
  { href: SCIENCE_EMBEDDING_PATH, label: "Embedding space", hint: "Proof-of-work analysis" },
];

export const HARNESS_PRICING_THESIS_LINKS: readonly ThesisDeepLink[] = [
  { href: SCIENCE_FEP_PATH, label: "Free Energy Principle", hint: "What you are paying to run" },
  { href: SCIENCE_UNSYS_PATH, label: LEARNING_MODEL_PUBLIC_LABEL, hint: "Learn, Verify, the generative model" },
];

export const VERIFICATION_PRICING_THESIS_LINKS: readonly ThesisDeepLink[] = [
  { href: SCIENCE_FEP_PATH, label: "Free Energy Principle", hint: "Reducing uncertainty" },
  { href: SCIENCE_UNSYS_PATH, label: LEARNING_MODEL_PUBLIC_LABEL, hint: "A generative model you can act on" },
];
