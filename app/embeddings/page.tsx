import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  ArchitecturalPlate,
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
    "Turn process traces into proof-of-work embeddings you can compare across a cohort: Reference Proximity, Mental Model Maturity, Skills, and AI use.",
  alternates: { canonical: `https://uncertain.systems${EMBEDDINGS_API_PATH}` },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

const EMBEDDINGS_SECTIONS = [
  { href: "#what-it-does", label: "What it does", hint: "Cohort scale" },
  { href: "#use-cases", label: "Where it fits", hint: "Four contexts" },
  { href: "#custom-protocols", label: "Custom protocols", hint: "Bespoke models" },
  { href: "#integration", label: "Integration", hint: "One HTTPS endpoint" },
  { href: "#learner-simulation", label: "Learner Simulation", hint: "Early access" },
  { href: "#privacy-pricing", label: "Privacy & Pricing", hint: "Hosted or on-prem" },
] as const;

export default function EmbeddingsProductPage() {
  return (
    <MarketingPageShell>
      <section className={`${MARKETING_SHELL} pt-8 pb-8 sm:pt-10 sm:pb-10`} data-embeddings-hero>
        <div className="arch-plate overflow-hidden">
          <div className="grid lg:grid-cols-12">
            <div className="flex min-w-0 flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
              <div>
                <div className="mb-5 inline-flex items-center gap-2 border border-[#7fa6d6]/35 bg-[#7fa6d6]/[0.1] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                  00 · {EMBEDDINGS_PRODUCT_COPY.eyebrow}
                </div>
                <h1 className="max-w-2xl text-[2rem] font-medium leading-[1.05] tracking-[-0.035em] text-[#e8eaee] sm:text-5xl lg:text-[3.25rem]">
                  {EMBEDDINGS_PRODUCT_COPY.title}
                </h1>
                <div className="mt-5 max-w-2xl space-y-4 text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
                  <p className="font-medium text-[#e8eaee]">{EMBEDDINGS_PRODUCT_COPY.lead}</p>
                  <p>{EMBEDDINGS_PRODUCT_COPY.body}</p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href={EMBEDDINGS_PRODUCT_COPY.primaryHref}
                  data-testid="embeddings-request-key-cta"
                  className={MARKETING_HERO_PRIMARY_CTA_CLASS}
                >
                  {EMBEDDINGS_PRODUCT_COPY.primaryCta}
                  <ArrowRight size={15} />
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

            <div className="flex min-w-0 flex-col border-t border-[#e8eaee]/10 bg-[#0a0c10]/70 lg:col-span-5 lg:border-t-0 lg:border-l">
              <div className="min-w-0 border-b border-[#e8eaee]/10">
                <ArchitecturalPlate
                  src="/aesthetics/Greco-futurism/HHnTrlMaAAAg_4I.jpeg"
                  alt="Curved white architectural observatory built into coastal cliffs above the sea"
                  aspectClass="aspect-[16/9]"
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="border-0"
                />
              </div>
              <nav aria-label="On this page" className="p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7fa6d6]">
                  ON THIS PAGE
                </p>
                <ol className="mt-3 divide-y divide-[#e8eaee]/10 border-t border-[#e8eaee]/10">
                  {EMBEDDINGS_SECTIONS.map((item, idx) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        className="group flex items-center justify-between py-2.5 text-sm transition hover:text-[#9bbbe2]"
                      >
                        <span className="flex items-center gap-3">
                          <span className="font-mono text-[10px] text-[#7fa6d6]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-medium text-[#e8eaee] group-hover:text-[#9bbbe2]">
                            {item.label}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7a838f]">
                          {item.hint}
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>
          </div>
        </div>
      </section>

      <section
        id="what-it-does"
        className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 sm:py-14`}
      >
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="01"
              eyebrow={EMBEDDINGS_PRODUCT_COPY.whatItDoes.eyebrow}
              title={EMBEDDINGS_PRODUCT_COPY.whatItDoes.title}
            />
          </div>
          <div className="arch-plate space-y-4 p-6 text-[15px] leading-[1.7] text-[#9aa3b0] sm:p-8 sm:text-base lg:col-span-7">
            <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p1}</p>
            <p>{EMBEDDINGS_PRODUCT_COPY.whatItDoes.p2}</p>
          </div>
        </div>
      </section>

      <section
        id="use-cases"
        className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 sm:py-14`}
        data-embeddings-use-cases
      >
        <SectionHeading
          index="02"
          eyebrow={EMBEDDINGS_PRODUCT_COPY.useCases.eyebrow}
          title={EMBEDDINGS_PRODUCT_COPY.useCases.title}
        />
        <div className="arch-plate mt-8 grid divide-y divide-[#e8eaee]/10 sm:grid-cols-2 sm:divide-y-0">
          {EMBEDDINGS_PRODUCT_COPY.useCases.items.map((item, idx) => (
            <div
              key={item.id}
              className={`p-6 sm:p-7 ${idx % 2 === 1 ? "sm:border-l sm:border-[#e8eaee]/10" : ""} ${
                idx >= 2 ? "sm:border-t sm:border-[#e8eaee]/10" : ""
              }`}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                02.{idx + 1}
              </p>
              <h3 className="mt-2 text-lg font-medium tracking-[-0.02em] text-[#e8eaee]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-sm leading-[1.65] text-[#9aa3b0]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="custom-protocols"
        className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 sm:py-14`}
        data-custom-protocols
        aria-labelledby="custom-protocols-heading"
      >
        <div className="arch-plate p-6 sm:p-8 lg:p-10">
          <SectionHeading
            index="03"
            eyebrow={EMBEDDINGS_PRODUCT_COPY.customProtocols.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.customProtocols.title}
            id="custom-protocols-heading"
          />
          <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
            {EMBEDDINGS_PRODUCT_COPY.customProtocols.body}
          </p>
          <div className="mt-7">
            <a
              href={EMBEDDINGS_PRODUCT_COPY.customProtocols.ctaHref}
              data-testid="custom-protocols-cta"
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {EMBEDDINGS_PRODUCT_COPY.customProtocols.cta}
              <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </section>

      <section
        id="integration"
        className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 sm:py-14`}
        data-embeddings-integration
      >
        <div className="arch-plate p-6 sm:p-8 lg:p-10">
          <SectionHeading
            index="04"
            eyebrow={EMBEDDINGS_PRODUCT_COPY.integration.eyebrow}
            title={EMBEDDINGS_PRODUCT_COPY.integration.title}
          />
          <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
            {EMBEDDINGS_PRODUCT_COPY.integration.body}
          </p>
          <div className="mt-7 grid gap-4 lg:grid-cols-12">
            <div className="border border-[#e8eaee]/18 bg-[#0a0c10] p-5 lg:col-span-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                {EMBEDDINGS_PRODUCT_COPY.integration.requestLabel}
              </p>
              <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-[#e8ecf4]">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.requestSnippet}</code>
              </pre>
            </div>
            <div className="border border-[#e8eaee]/18 bg-[#0a0c10] p-5 lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                {EMBEDDINGS_PRODUCT_COPY.integration.responseLabel}
              </p>
              <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-[#e8ecf4]">
                <code>{EMBEDDINGS_PRODUCT_COPY.integration.responseSnippet}</code>
              </pre>
            </div>
          </div>
          <p className="mt-4 font-mono text-[11px] text-[#7a838f]">
            {EMBEDDINGS_PRODUCT_COPY.integration.caption}
          </p>
        </div>
      </section>

      <section
        id="learner-simulation"
        className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 sm:py-14`}
        data-learner-simulation
        aria-labelledby="learner-simulation-heading"
      >
        <div className="arch-plate border-l-4 border-l-[#7fa6d6] p-6 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionHeading
                index="05"
                eyebrow={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.tag}
                title={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.heading}
                id="learner-simulation-heading"
              />
              <p className="mt-4 text-lg font-medium leading-snug tracking-[-0.02em] text-[#e8eaee] sm:text-xl">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.subheading}
              </p>
              <p className="mt-4 text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.body}
              </p>
              <div className="mt-7">
                <a
                  href={EMBEDDINGS_PRODUCT_COPY.learnerSimulation.ctaHref}
                  data-testid="learner-simulation-early-access-cta"
                  className={MARKETING_HERO_PRIMARY_CTA_CLASS}
                >
                  {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.cta}
                  <ArrowRight size={15} />
                </a>
              </div>
            </div>

            <div className="border-t border-[#e8eaee]/10 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7fa6d6]">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.listTitle}
              </p>
              <ol className="mt-4 divide-y divide-[#e8eaee]/12 border-t border-[#e8eaee]/12">
                {EMBEDDINGS_PRODUCT_COPY.learnerSimulation.items.map((item, idx) => (
                  <li key={item} className="flex gap-3 py-3 text-sm leading-relaxed text-[#9aa3b0]">
                    <span className="font-mono text-[10px] font-medium text-[#7fa6d6]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section
        id="privacy-pricing"
        className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 pb-16 sm:py-14 sm:pb-20`}
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="arch-plate p-6 sm:p-8" data-embeddings-privacy>
            <SectionHeading
              index="06"
              eyebrow={EMBEDDINGS_PRODUCT_COPY.privacy.eyebrow}
              title={EMBEDDINGS_PRODUCT_COPY.privacy.title}
            />
            <p className="mt-4 text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
              {EMBEDDINGS_PRODUCT_COPY.privacy.body}
            </p>
          </div>
          <div
            className="arch-plate flex flex-col justify-between p-6 sm:p-8"
            data-embeddings-pricing
          >
            <div>
              <SectionHeading
                index="07"
                eyebrow={EMBEDDINGS_PRODUCT_COPY.pricing.eyebrow}
                title={EMBEDDINGS_PRODUCT_COPY.pricing.title}
              />
              <p className="mt-4 text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
                {EMBEDDINGS_PRODUCT_COPY.pricing.body}
              </p>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#e8eaee]/10 pt-6">
              <a
                href={EMBEDDINGS_PRODUCT_COPY.pricing.contactHref}
                className={MARKETING_HERO_PRIMARY_CTA_CLASS}
              >
                {EMBEDDINGS_PRODUCT_COPY.pricing.contactCta}
                <ArrowRight size={15} />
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
