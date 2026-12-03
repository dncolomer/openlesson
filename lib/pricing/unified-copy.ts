/**
 * Public pricing copy: open-source on-prem by default, Proof-of-Work Embeddings API
 * (institutions + developers), optional managed hosting with pass-through xAI cost,
 * and one-off setup and calibration.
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
  lead: "Uncertain Systems is open source and runs on your own stack, with your own LLM and documents, so student content stays with you. For embeddings, use our hosted API (only the behavioral trace data required is sent, and it can be hashed before leaving your stack) or deploy the embeddings model on-prem so no data leaves your infrastructure at all.",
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
      body: "Runs on your own stack with your own LLM and documents, keeping student content inside your infrastructure. Pair it with our hosted Embeddings API (behavioral trace data only, optionally hashed before leaving your stack) or deploy the embeddings model on-prem so nothing leaves your network.",
      cta: "GitHub",
      href: GITHUB_REPO_HREF,
    },
    {
      id: "embeddings",
      name: "Proof-of-Work Embeddings API (institutions)",
      priceLabel: "€0.50–1 per active learner / month",
      cadence: "annual commitment with usage cap",
      body: "Send process traces from your on-prem deployment or your own app to our hosted API and receive embeddings back. Sold as an annual commitment with a usage cap. On-prem deployment of the embeddings model is also available; talk to us for pricing.",
      cta: "Talk to us",
      href: discoveryMailto("Proof-of-Work Embeddings API (institutions)"),
      secondaryCta: "How it works",
      secondaryHref: EMBEDDINGS_API_PATH,
    },
    {
      id: "embeddings-developers",
      name: "Proof-of-Work Embeddings API (developers)",
      priceLabel: "Free tier, then pay-as-you-go",
      cadence: "per 1,000 calls",
      body: "Free tier for prototyping, then pay-as-you-go per 1,000 calls with volume discounts. Request a key for current rates.",
      cta: "Request a key",
      href: discoveryMailto("Proof-of-Work Embeddings API key"),
      secondaryCta: "How it works",
      secondaryHref: EMBEDDINGS_API_PATH,
    },
    {
      id: "hosted",
      name: "Hosted by us",
      priceLabel: "From €300/month",
      cadence: "plus exact xAI cost",
      body: "We run Uncertain Systems for you. Each client receives its own xAI API key, and model usage passes through at exact cost with no markup. Hosting starts at €300/month for small teams and €1,000–2,000/month for universities depending on active learners.",
      cta: "Talk to us",
      href: discoveryMailto("Hosted Uncertain Systems"),
    },
  ] satisfies readonly PricingOffer[],
  note: "No credits and no in-app checkout. Invoicing is handled directly outside the app.",
  custom: {
    id: "custom",
    eyebrow: "SETUP",
    name: "Setup and calibration",
    priceLabel: "One-off fee",
    cadence: "talk to us",
    body: "Hands-on setup and calibration for institutions deploying on-prem or configuring their first verification protocols.",
    cta: `Contact ${ENTERPRISE_SETUP_EMAIL}`,
    mailto: ENTERPRISE_SETUP_MAILTO,
  },
} as const;
