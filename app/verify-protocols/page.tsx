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
  MarketingDirectoryHero,
} from "@/components/marketing/MarketingDirectoryHero";
import { TrackedCtaLink } from "@/components/TrackedCtaLink";
import { KNOWLEDGE_VERIFICATION_PATH } from "@/lib/marketing/paths";
import {
  VERIFICATION_APPROACH_COPY,
  VERIFICATION_FLOW_COPY,
  VERIFICATION_PLATFORM_COPY,
  VERIFICATION_PRODUCT_COPY,
} from "@/lib/marketing/verification-product";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: `https://uncertain.systems${KNOWLEDGE_VERIFICATION_PATH}`,
});

export const metadata: Metadata = {
  title: "Embeddable Knowledge Verification Protocols",
  description: VERIFICATION_PRODUCT_COPY.lead,
  alternates: { canonical: `https://uncertain.systems${KNOWLEDGE_VERIFICATION_PATH}` },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

export default function KnowledgeVerificationPage() {
  return (
    <MarketingPageShell>
      <MarketingDirectoryHero
        eyebrows={[VERIFICATION_PRODUCT_COPY.eyebrow]}
        title={VERIFICATION_PRODUCT_COPY.title}
        directoryEyebrow={VERIFICATION_APPROACH_COPY.directoryEyebrow}
        directoryTitle={VERIFICATION_APPROACH_COPY.directoryTitle}
        links={VERIFICATION_APPROACH_COPY.thesisLinks}
        marker="verification"
        plate={{
          plateNumber: "PLATE V",
          label: "COLONNADE · GRECO-FUTURISM",
          src: "/aesthetics/Greco-futurism/HHnTrgVaQAAP-_3.jpeg",
          alt: "Classical marble colonnade with geometric floor inlays",
        }}
        actions={
          <>
            <TrackedCtaLink
              href={VERIFICATION_PRODUCT_COPY.discoveryHref}
              label={VERIFICATION_PRODUCT_COPY.discoveryCta}
              location="verification_hero"
              page={KNOWLEDGE_VERIFICATION_PATH}
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {VERIFICATION_PRODUCT_COPY.discoveryCta}
              <ArrowRight size={15} />
            </TrackedCtaLink>
            <Link
              href={VERIFICATION_PRODUCT_COPY.pricingHref}
              className={MARKETING_HERO_SECONDARY_CTA_CLASS}
            >
              {VERIFICATION_PRODUCT_COPY.pricingCta}
            </Link>
          </>
        }
      >
        <p>{VERIFICATION_PRODUCT_COPY.lead}</p>
        <p>{VERIFICATION_PRODUCT_COPY.body}</p>
      </MarketingDirectoryHero>

      <section
        id="platform"
        className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-12 sm:py-16`}
      >
        <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="arch-plate flex flex-col justify-center p-6 sm:p-8 lg:col-span-5">
            <SectionHeading
              index="01"
              eyebrow={VERIFICATION_PLATFORM_COPY.eyebrow}
              title={VERIFICATION_PLATFORM_COPY.title}
            />
            <p className="mt-5 text-[15px] leading-[1.68] text-[#a9b7cc] sm:text-base">
              {VERIFICATION_PLATFORM_COPY.p1}
            </p>
            <p className="mt-3.5 text-sm leading-[1.65] text-[#7e91ac] sm:text-[15px]">
              {VERIFICATION_PLATFORM_COPY.p2}
            </p>
          </div>
          <div className="lg:col-span-7" data-landing-knowledge-visual>
            <ArchitecturalPlate
              plateNumber="FIG. 01"
              label={VERIFICATION_PLATFORM_COPY.visualCaption}
              src={VERIFICATION_PLATFORM_COPY.imageSrc}
              alt={VERIFICATION_PLATFORM_COPY.imageAlt}
              aspectClass="aspect-[16/10]"
              fit="contain"
              darkMat
              priority
              caption={VERIFICATION_PLATFORM_COPY.visualBody}
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="h-full"
            />
          </div>
        </div>
      </section>

      <section
        id="flow"
        className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-12 sm:py-16`}
        data-verification-flow
      >
        <div className="arch-plate overflow-hidden">
          <div className="border-b border-[#bad2f5]/14 p-6 sm:p-8">
            <SectionHeading
              index="02"
              eyebrow={VERIFICATION_FLOW_COPY.eyebrow}
              title={VERIFICATION_FLOW_COPY.title}
            />
          </div>
          <ol className="grid divide-y divide-[#bad2f5]/14 md:grid-cols-3 md:divide-x md:divide-y-0">
            {VERIFICATION_FLOW_COPY.steps.map((step, index) => (
              <li key={step.title} className="p-6 sm:p-7">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#5eb1ff]">
                  02.{index + 1}
                </p>
                <h3 className="mt-2.5 text-xl font-medium tracking-[-0.02em] text-[#eef2f8]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-[1.65] text-[#a9b7cc]">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="border-t border-[#bad2f5]/14 bg-[#0e192b]/70 px-6 py-5 sm:px-8">
            <p className="text-sm leading-relaxed text-[#a9b7cc] sm:text-[15px]">
              {VERIFICATION_FLOW_COPY.aiNote}
            </p>
          </div>
        </div>
      </section>

      <section
        id="approach"
        className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-12 pb-16 sm:py-16 sm:pb-20`}
      >
        <SectionHeading
          index="03"
          eyebrow={VERIFICATION_APPROACH_COPY.eyebrow}
          title={VERIFICATION_APPROACH_COPY.title}
        />
        <div className="arch-plate mt-8 p-6 text-[15px] leading-[1.72] text-[#a9b7cc] sm:p-8 sm:text-base lg:p-10">
          <p>{VERIFICATION_APPROACH_COPY.p1}</p>
          <p className="mt-4">{VERIFICATION_APPROACH_COPY.p2}</p>
          <p className="mt-4">{VERIFICATION_APPROACH_COPY.p3}</p>
          <p className="mt-4 font-medium text-[#eef2f8]" data-landing-epistemic-foraging>
            The session searches for information that reduces uncertainty about what is held. That
            policy is{" "}
            <Link
              href={VERIFICATION_APPROACH_COPY.foragingHref}
              className="text-[#5eb1ff] underline decoration-[#5eb1ff]/45 underline-offset-4 transition hover:decoration-[#5eb1ff]"
            >
              epistemic foraging
            </Link>
            .
          </p>
          <div className="mt-6 border-t border-[#bad2f5]/14 pt-6">
            <p className="text-sm text-[#7e91ac]">{VERIFICATION_APPROACH_COPY.related}</p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2.5">
              {VERIFICATION_APPROACH_COPY.relatedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center text-sm font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                >
                  {link.label}
                  <ArrowRight className="ml-2" size={14} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
