import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageShell, SectionHeading } from "@/components/marketing/MarketingChrome";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MARKETING_HERO_SECONDARY_CTA_CLASS,
} from "@/components/marketing/MarketingDirectoryHero";
import { EMBEDDINGS_API_PATH } from "@/lib/marketing/paths";
import { EMBEDDINGS_PRODUCT_COPY } from "@/lib/marketing/embeddings-product";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: `https://uncertain.systems${EMBEDDINGS_API_PATH}`,
});

export const metadata: Metadata = {
  title: "Proof-of-Work Embeddings API",
  description:
    "Turn process traces into embeddings you can compare, cluster, and flag outliers on across a cohort.",
  alternates: { canonical: `https://uncertain.systems${EMBEDDINGS_API_PATH}` },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

export default function EmbeddingsProductPage() {
  return (
    <MarketingPageShell image="/aesthetics/Greco-futurism/HHnTrf2acAA1Juo.jpeg">
      <section className={`${MARKETING_SHELL} pb-8 pt-10 sm:pt-14 lg:pt-16`} data-embeddings-hero>
        <div className="nocturne-surface p-7 sm:p-10 lg:p-14">
          <p className="nocturne-kicker mb-5">{EMBEDDINGS_PRODUCT_COPY.eyebrow}</p>
          <h1 className="max-w-3xl text-4xl font-normal leading-[1.08] tracking-[-0.03em] text-[#f2efe9] sm:text-5xl lg:text-[3.35rem]">
            {EMBEDDINGS_PRODUCT_COPY.title}
          </h1>
          <div className="mt-6 max-w-2xl space-y-4 text-base leading-[1.7] text-[#a8a298] sm:text-[1.0625rem]">
            <p className="text-[#d8d3ca]">{EMBEDDINGS_PRODUCT_COPY.lead}</p>
            <p>{EMBEDDINGS_PRODUCT_COPY.body}</p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href={EMBEDDINGS_PRODUCT_COPY.primaryHref}
              data-testid="embeddings-request-key-cta"
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {EMBEDDINGS_PRODUCT_COPY.primaryCta}
              <ArrowRight className="ml-2" size={16} />
            </a>
            <Link
              href={EMBEDDINGS_PRODUCT_COPY.secondaryHref}
              data-testid="embeddings-pricing-link"
              className={MARKETING_HERO_SECONDARY_CTA_CLASS}
            >
              {EMBEDDINGS_PRODUCT_COPY.secondaryCta}
            </Link>
          </div>
        </div>
      </section>

      <section id="what-it-does" className={`${MARKETING_SHELL} pt-10 sm:pt-14`}>
        <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.whatItDoes.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.whatItDoes.title}
          />
          <div className="mt-5 max-w-2xl space-y-4 text-base leading-[1.7] text-[#a8a298]">
            <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p1}</p>
            <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p2}</p>
          </div>
        </div>
      </section>

      <section id="use-cases" className={`${MARKETING_SHELL} pt-10 sm:pt-14`} data-embeddings-use-cases>
        <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.useCases.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.useCases.title}
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {EMBEDDINGS_PRODUCT_COPY.useCases.items.map((item) => (
              <div
                key={item.id}
                className="rounded-[2px] border border-[#f2efe9]/[0.07] bg-[#141311]/70 p-6 transition hover:border-[#d2a464]/30"
              >
                <h3 className="text-lg font-medium tracking-[-0.015em] text-[#f2efe9]">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-[1.7] text-[#a8a298]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="integration" className={`${MARKETING_SHELL} pt-10 sm:pt-14`} data-embeddings-integration>
        <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.integration.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.integration.title}
          />
          <p className="mt-5 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
            {EMBEDDINGS_PRODUCT_COPY.integration.body}
          </p>
          <div className="mt-8 grid gap-5 lg:grid-cols-12">
            <div className="rounded-[2px] border border-[#f2efe9]/[0.08] bg-[#131210] p-5 lg:col-span-7">
              <p className="nocturne-kicker-muted">
                {EMBEDDINGS_PRODUCT_COPY.integration.requestLabel}
              </p>
              <pre className="mt-4 overflow-x-auto font-mono text-xs leading-relaxed text-[#e4dfd6]">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.requestSnippet}</code>
              </pre>
            </div>
            <div className="rounded-[2px] border border-[#f2efe9]/[0.08] bg-[#131210] p-5 lg:col-span-5">
              <p className="nocturne-kicker-muted">
                {EMBEDDINGS_PRODUCT_COPY.integration.responseLabel}
              </p>
              <pre className="mt-4 overflow-x-auto font-mono text-xs leading-relaxed text-[#e4dfd6]">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.responseSnippet}</code>
              </pre>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#7a756d]">
            {EMBEDDINGS_PRODUCT_COPY.integration.caption}
          </p>
        </div>
      </section>

      <section
        id="learner-simulation"
        className={`${MARKETING_SHELL} pt-10 sm:pt-14`}
        data-learner-simulation
        aria-labelledby="learner-simulation-heading"
      >
        <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.tag}
            title={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.heading}
            id="learner-simulation-heading"
          />
          <p className="mt-5 max-w-2xl text-lg font-medium leading-snug tracking-[-0.015em] text-[#f2efe9] sm:text-xl">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.subheading}
          </p>
          <p className="mt-4 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.body}
          </p>
          <p className="mt-7 font-medium text-[#e4dfd6]">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.listTitle}
          </p>
          <ul className="mt-3.5 max-w-2xl list-disc space-y-2.5 pl-5 text-base leading-[1.7] text-[#a8a298] marker:text-[#d2a464]/70">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-8">
            <a
              href={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.ctaHref}
              data-testid="learner-simulation-early-access-cta"
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.cta}
              <ArrowRight className="ml-2" size={16} />
            </a>
          </div>
        </div>
      </section>

      <section id="privacy-pricing" className={`${MARKETING_SHELL} pb-20 pt-10 sm:pb-28 sm:pt-14`}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="nocturne-surface p-7 sm:p-10" data-embeddings-privacy>
            <SectionHeading
              eyebrow={EMBEDDINGS_PRODUCT_COPY.privacy.eyebrow}
              title={EMBEDDINGS_PRODUCT_COPY.privacy.title}
            />
            <p className="mt-5 text-base leading-[1.7] text-[#a8a298]">
              {EMBEDDINGS_PRODUCT_COPY.privacy.body}
            </p>
          </div>
          <div className="nocturne-surface flex flex-col justify-between p-7 sm:p-10" data-embeddings-pricing>
            <div>
              <SectionHeading
                eyebrow={EMBEDDINGS_PRODUCT_COPY.pricing.eyebrow}
                title={EMBEDDINGS_PRODUCT_COPY.pricing.title}
              />
              <p className="mt-5 text-base leading-[1.7] text-[#a8a298]">
                {EMBEDDINGS_PRODUCT_COPY.pricing.body}
              </p>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href={EMBEDDINGS_PRODUCT_COPY.pricing.contactHref}
                className={MARKETING_HERO_PRIMARY_CTA_CLASS}
              >
                {EMBEDDINGS_PRODUCT_COPY.pricing.contactCta}
                <ArrowRight className="ml-2" size={16} />
              </a>
              <Link
                href={EMBEDDINGS_PRODUCT_COPY.pricing.pricingHref}
                className={MARKETING_HERO_SECONDARY_CTA_CLASS}
              >
                {EMBEDDINGS_PRODUCT_COPY.pricing.pricingCta}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
