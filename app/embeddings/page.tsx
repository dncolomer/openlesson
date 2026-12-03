import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  ClassicalAnchorPlate,
  MarketingPageShell,
  SectionHeading,
} from "@/components/marketing/MarketingChrome";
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
      <section
        className={`${MARKETING_SHELL} pb-14 pt-12 sm:pb-20 sm:pt-16 lg:pt-20`}
        data-embeddings-hero
      >
        <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
          {EMBEDDINGS_PRODUCT_COPY.eyebrow}
        </p>
        <h1 className="font-display mt-4 max-w-4xl text-4xl font-normal leading-[1.06] tracking-[-0.02em] text-[#181715] sm:text-5xl lg:text-[4rem]">
          {EMBEDDINGS_PRODUCT_COPY.title}
        </h1>
        <div className="mt-6 max-w-2xl space-y-4 text-[16px] leading-[1.7] text-[#4A4640] sm:text-[17px]">
          <p>{EMBEDDINGS_PRODUCT_COPY.lead}</p>
          <p>{EMBEDDINGS_PRODUCT_COPY.body}</p>
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-3">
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

        <div className="mt-14 sm:mt-16">
          <ClassicalAnchorPlate
            src="/aesthetics/Greco-futurism/HHnTrlMaAAAg_4I.jpeg"
            alt="Curved white Mediterranean rotunda overlooking dusk water and mountains"
            plateNumber="Plate IV · Process Representation"
            caption="Cohort-scale comparison of working traces without replacing your existing workflow."
            priority
          />
        </div>
      </section>

      <section
        id="what-it-does"
        className="border-t border-[#181715]/10 py-16 sm:py-24"
      >
        <div className={MARKETING_SHELL}>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow={EMBEDDINGS_PRODUCT_COPY.whatItDoes.eyebrow}
                title={EMBEDDINGS_PRODUCT_COPY.whatItDoes.title}
              />
            </div>
            <div className="space-y-4 text-[16px] leading-[1.7] text-[#4A4640] lg:col-span-7 lg:pt-8">
              <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p1}</p>
              <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p2}</p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="use-cases"
        className="border-t border-[#181715]/10 bg-[#FAF8F4] py-16 sm:py-24"
        data-embeddings-use-cases
      >
        <div className={MARKETING_SHELL}>
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.useCases.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.useCases.title}
          />
          <div className="mt-12 grid gap-x-12 gap-y-10 border-t border-[#181715]/12 pt-10 sm:grid-cols-2">
            {EMBEDDINGS_PRODUCT_COPY.useCases.items.map((item, index) => (
              <div key={item.id} className="border-b border-[#181715]/10 pb-8">
                <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="font-display mt-2 text-2xl font-normal text-[#181715]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.7] text-[#4A4640]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="integration"
        className="border-t border-[#181715]/10 py-16 sm:py-24"
        data-embeddings-integration
      >
        <div className={MARKETING_SHELL}>
          <SectionHeading
            eyebrow={EMBEDDINGS_PRODUCT_COPY.integration.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.integration.title}
          />
          <p className="mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#4A4640]">
            {EMBEDDINGS_PRODUCT_COPY.integration.body}
          </p>
          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <div className="bg-[#181715] p-6 text-[#F2EFE9] lg:col-span-7">
              <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#A8A095]">
                {EMBEDDINGS_PRODUCT_COPY.integration.requestLabel}
              </p>
              <pre className="font-mono-editorial mt-4 overflow-x-auto text-xs leading-relaxed text-[#F2EFE9]">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.requestSnippet}</code>
              </pre>
            </div>
            <div className="bg-[#181715] p-6 text-[#F2EFE9] lg:col-span-5">
              <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#A8A095]">
                {EMBEDDINGS_PRODUCT_COPY.integration.responseLabel}
              </p>
              <pre className="font-mono-editorial mt-4 overflow-x-auto text-xs leading-relaxed text-[#F2EFE9]">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.responseSnippet}</code>
              </pre>
            </div>
          </div>
          <p className="mt-3 text-xs text-[#787166]">
            {EMBEDDINGS_PRODUCT_COPY.integration.caption}
          </p>
        </div>
      </section>

      <section
        id="learner-simulation"
        className="border-y border-[#181715]/10 bg-[#EFEAE0]/60 py-16 sm:py-24"
        data-learner-simulation
        aria-labelledby="learner-simulation-heading"
      >
        <div className={MARKETING_SHELL}>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.tag}
                title={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.heading}
                id="learner-simulation-heading"
              />
              <p className="font-display mt-4 text-2xl font-normal leading-snug text-[#181715]">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.subheading}
              </p>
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
            <div className="lg:col-span-7 lg:pt-8">
              <p className="text-[16px] leading-[1.7] text-[#4A4640]">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.body}
              </p>
              <p className="font-mono-editorial mt-8 text-[11px] uppercase tracking-[0.2em] text-[#787166]">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.listTitle}
              </p>
              <ul className="mt-4 divide-y divide-[#181715]/12 border-t border-[#181715]/12 text-[15px] leading-relaxed text-[#4A4640]">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.items.map((item) => (
                  <li key={item} className="py-3.5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="privacy-pricing" className={`${MARKETING_SHELL} py-16 sm:py-24`}>
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-16">
          <div data-embeddings-privacy>
            <SectionHeading
              eyebrow={EMBEDDINGS_PRODUCT_COPY.privacy.eyebrow}
              title={EMBEDDINGS_PRODUCT_COPY.privacy.title}
            />
            <p className="mt-5 text-[16px] leading-[1.7] text-[#4A4640]">
              {EMBEDDINGS_PRODUCT_COPY.privacy.body}
            </p>
          </div>
          <div
            className="flex flex-col justify-between border-t border-[#181715]/12 pt-10 lg:border-l lg:border-t-0 lg:pl-14 lg:pt-0"
            data-embeddings-pricing
          >
            <div>
              <SectionHeading
                eyebrow={EMBEDDINGS_PRODUCT_COPY.pricing.eyebrow}
                title={EMBEDDINGS_PRODUCT_COPY.pricing.title}
              />
              <p className="mt-5 text-[16px] leading-[1.7] text-[#4A4640]">
                {EMBEDDINGS_PRODUCT_COPY.pricing.body}
              </p>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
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
