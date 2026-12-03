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
    <MarketingPageShell>
      <section className={`${MARKETING_SHELL} pb-4 pt-8 sm:pt-10`} data-embeddings-hero>
        <div className="console-copy p-6 sm:p-8 lg:p-10">
          <div className="console-chip mb-6 inline-block rounded-none px-3 py-1 font-mono text-[10px] uppercase tracking-[2px] text-neutral-500">
            {EMBEDDINGS_PRODUCT_COPY.eyebrow}
          </div>
          <h1 className="max-w-3xl text-4xl font-medium leading-[1.06] tracking-[-1.8px] text-white sm:text-5xl">
            {EMBEDDINGS_PRODUCT_COPY.title}
          </h1>
          <div className="mt-5 max-w-3xl space-y-4 text-base leading-relaxed text-zinc-400 sm:text-lg">
            <p>{EMBEDDINGS_PRODUCT_COPY.lead}</p>
            <p>{EMBEDDINGS_PRODUCT_COPY.body}</p>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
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

      <section id="what-it-does" className={`${MARKETING_SHELL} pt-3`}>
        <div className="console-copy p-6 sm:p-8">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.whatItDoes.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.whatItDoes.title}
          />
          <div className="mt-4 max-w-3xl space-y-3 text-base leading-relaxed text-zinc-400">
            <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p1}</p>
            <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p2}</p>
          </div>
        </div>
      </section>

      <section id="use-cases" className={`${MARKETING_SHELL} pt-3`} data-embeddings-use-cases>
        <div className="console-copy p-6 sm:p-8">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.useCases.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.useCases.title}
          />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {EMBEDDINGS_PRODUCT_COPY.useCases.items.map((item) => (
              <div
                key={item.id}
                className="border border-zinc-800/90 bg-black/30 p-5"
              >
                <h3 className="text-lg font-medium tracking-[-0.3px] text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="custom-protocols"
        className={`${MARKETING_SHELL} pt-3`}
        data-custom-protocols
        aria-labelledby="custom-protocols-heading"
      >
        <div className="console-copy p-6 sm:p-8">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.customProtocols.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.customProtocols.title}
            id="custom-protocols-heading"
          />
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-400">
            {EMBEDDINGS_PRODUCT_COPY.customProtocols.body}
          </p>
          <div className="mt-7">
            <a
              href={EMBEDDINGS_PRODUCT_COPY.customProtocols.ctaHref}
              data-testid="custom-protocols-cta"
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {EMBEDDINGS_PRODUCT_COPY.customProtocols.cta}
              <ArrowRight className="ml-2" size={16} />
            </a>
          </div>
        </div>
      </section>

      <section id="integration" className={`${MARKETING_SHELL} pt-3`} data-embeddings-integration>
        <div className="console-copy p-6 sm:p-8">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.integration.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.integration.title}
          />
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-400">
            {EMBEDDINGS_PRODUCT_COPY.integration.body}
          </p>
          <div className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="border border-zinc-800/90 bg-black/60 p-4 lg:col-span-7">
              <p className="font-mono text-[10px] uppercase tracking-[1.8px] text-zinc-500">
                {EMBEDDINGS_PRODUCT_COPY.integration.requestLabel}
              </p>
              <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-zinc-200">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.requestSnippet}</code>
              </pre>
            </div>
            <div className="border border-zinc-800/90 bg-black/60 p-4 lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-[1.8px] text-zinc-500">
                {EMBEDDINGS_PRODUCT_COPY.integration.responseLabel}
              </p>
              <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-zinc-200">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.responseSnippet}</code>
              </pre>
            </div>
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            {EMBEDDINGS_PRODUCT_COPY.integration.caption}
          </p>
        </div>
      </section>

      <section
        id="learner-simulation"
        className={`${MARKETING_SHELL} pt-3`}
        data-learner-simulation
        aria-labelledby="learner-simulation-heading"
      >
        <div className="console-copy p-6 sm:p-8">
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.tag}
            title={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.heading}
            id="learner-simulation-heading"
          />
          <p className="mt-4 max-w-3xl text-lg font-medium leading-snug tracking-[-0.3px] text-white sm:text-xl">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.subheading}
          </p>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-400">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.body}
          </p>
          <p className="mt-6 font-medium text-white">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.listTitle}
          </p>
          <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-5 text-base leading-relaxed text-zinc-400">
            {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-7">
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

      <section id="privacy-pricing" className={`${MARKETING_SHELL} pb-12 pt-3 sm:pb-14`}>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="console-copy p-6 sm:p-8" data-embeddings-privacy>
            <SectionHeading
              eyebrow={EMBEDDINGS_PRODUCT_COPY.privacy.eyebrow}
              title={EMBEDDINGS_PRODUCT_COPY.privacy.title}
            />
            <p className="mt-4 text-base leading-relaxed text-zinc-400">
              {EMBEDDINGS_PRODUCT_COPY.privacy.body}
            </p>
          </div>
          <div className="console-copy flex flex-col justify-between p-6 sm:p-8" data-embeddings-pricing>
            <div>
              <SectionHeading
                eyebrow={EMBEDDINGS_PRODUCT_COPY.pricing.eyebrow}
                title={EMBEDDINGS_PRODUCT_COPY.pricing.title}
              />
              <p className="mt-4 text-base leading-relaxed text-zinc-400">
                {EMBEDDINGS_PRODUCT_COPY.pricing.body}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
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
