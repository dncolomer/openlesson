/**
 * Public pricing copy: open-source on-prem by default, usage-based Proof-of-Work
 * Embeddings API, optional managed hosting with pass-through xAI cost, and one-off setup.
 */
import {
  ACADEMY_K_HREF,
  EMBEDDINGS_API_PATH,
  ENTERPRISE_SETUP_EMAIL,
  ENTERPRISE_SETUP_MAILTO,
  GITHUB_REPO_HREF,
  discoveryMailto,
} from "@/lib/marketing/paths";

export type PricingOffer = {
  readonly id: string;
  readonly name: string;
  readonly priceLabel: string;
  readonly cadence: string;
  readonly body: string;
  readonly cta: string;
  readonly href: string;
  readonly secondaryCta?: string;
  readonly secondaryHref?: string;
};

export const UNIFIED_PRICING_COPY = {
  eyebrow: "PRICING",
  title: "Open source software. Paid embeddings.",
  lead: "OpenLesson is open source and runs on your own stack by default. You bring your own LLM keys and your own document store. No data leaves your servers. The paid piece is the Proof-of-Work Embeddings API, billed on usage.",
  githubHref: GITHUB_REPO_HREF,
  githubCta: "GitHub",
  embeddingsHref: EMBEDDINGS_API_PATH,
  embeddingsCta: "Proof-of-Work Embeddings API",
  academyHref: ACADEMY_K_HREF,
  academyCta: "Academy-k",
  offers: [
    {
      id: "self-host",
      name: "On-prem / self-hosted",
      priceLabel: "Free",
      cadence: "open source",
      body: "Run OpenLesson on your own servers with your own LLM keys and your own document store. No data leaves your network.",
      cta: "GitHub",
      href: GITHUB_REPO_HREF,
    },
    {
      id: "embeddings",
      name: "Proof-of-Work Embeddings API",
      priceLabel: "Usage-based",
      cadence: "talk to us",
      body: "The one paid service. Send process traces from your on-prem deployment or your own app and get embeddings back. Billed on usage.",
      cta: "Talk to us",
      href: discoveryMailto("Proof-of-Work Embeddings API"),
      secondaryCta: "How it works",
      secondaryHref: EMBEDDINGS_API_PATH,
    },
    {
      id: "hosted",
      name: "Hosted by us",
      priceLabel: "Fixed monthly hosting fee",
      cadence: "talk to us",
      body: "We run OpenLesson for you. Each client gets its own xAI API key. Model usage passes through at exact cost with no markup, plus a fixed monthly hosting fee.",
      cta: "Talk to us",
      href: discoveryMailto("Hosted OpenLesson"),
    },
  ] satisfies readonly PricingOffer[],
  note: "No credits and no in-app checkout. Invoicing happens outside the app.",
  custom: {
    id: "custom",
    eyebrow: "SETUP",
    name: "Setup and calibration",
    priceLabel: "One-off fee",
    cadence: "talk to us",
    body: "For institutions that want help deploying on-prem or calibrating their first verification protocols.",
    cta: `Contact ${ENTERPRISE_SETUP_EMAIL}`,
    mailto: ENTERPRISE_SETUP_MAILTO,
  },
} as const;
