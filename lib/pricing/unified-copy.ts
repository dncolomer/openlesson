/**
 * Public pricing copy — open source, self-host, embeddings license, hosted platform.
 * Dollars stay off the page until we set them. Course authoring lives on Academy-k.
 */
import {
  ACADEMY_K_HREF,
  ENTERPRISE_SETUP_EMAIL,
  ENTERPRISE_SETUP_MAILTO,
  GITHUB_REPO_HREF,
} from "@/lib/marketing/paths";

export const UNIFIED_PRICING_COPY = {
  eyebrow: "PRICING",
  title: "Open source, then a platform fee.",
  lead: "Embeddable Knowledge Verification Protocols are open source. Self-host the app. License Path embeddings. If we host it, there is a monthly platform fee. There are no credit packs and no in-app checkout.",
  githubHref: GITHUB_REPO_HREF,
  githubCta: "GitHub",
  academyHref: ACADEMY_K_HREF,
  academyCta: "Academy-k",
  offers: [
    {
      id: "open-source",
      name: "Open source",
      priceLabel: "Free",
      cadence: "clone the repo",
      body: "This is an open-source verification protocol. Clone it, run npm run dev:local, and run it on your laptop or your cloud.",
      cta: "GitHub",
      href: GITHUB_REPO_HREF,
    },
    {
      id: "self-host",
      name: "Self-host",
      priceLabel: "No platform fee",
      cadence: "your machines",
      body: "Bring Postgres, an LLM, and a file store. You run the protocol UI and APIs. We do not charge a platform fee.",
      cta: "Install from GitHub",
      href: GITHUB_REPO_HREF,
    },
    {
      id: "embeddings",
      name: "Embeddings",
      priceLabel: "Monthly fee",
      cadence: "usage cap",
      body: "The Path model is licensed. Same small monthly fee with a usage cap whether you call our private embeddings API or run the model next to your app.",
      cta: `Contact ${ENTERPRISE_SETUP_EMAIL}`,
      href: ENTERPRISE_SETUP_MAILTO,
    },
    {
      id: "hosted",
      name: "Hosted platform",
      priceLabel: "Monthly platform fee",
      cadence: "plus embeddings",
      body: "If you want us to run Embeddable Knowledge Verification Protocols on uncertain.systems, there is a monthly platform fee. We create the org, users, and LLM, store, and embeddings keys.",
      cta: `Contact ${ENTERPRISE_SETUP_EMAIL}`,
      href: ENTERPRISE_SETUP_MAILTO,
    },
  ],
  note: "What you do not pay in-product: no credit packs, no per-click checkout, no SSO upsell. Invoices happen outside the product.",
  custom: {
    id: "custom",
    eyebrow: "CUSTOM",
    name: "Custom setup",
    priceLabel: "Contact",
    body: "Mix hosted platform, embeddings license, or a scoped build.",
    cta: `Contact ${ENTERPRISE_SETUP_EMAIL}`,
    mailto: ENTERPRISE_SETUP_MAILTO,
  },
} as const;
