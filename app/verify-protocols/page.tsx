import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageShell, SectionHeading } from "@/components/marketing/MarketingChrome";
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
import {
  MARKETING_MEDIA_FILL_CLASS,
  MARKETING_MEDIA_STAGE_CLASS,
  MARKETING_SHELL,
} from "@/lib/marketing/shell";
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
              <ArrowRight className="ml-2" size={16} />
            </TrackedCtaLink>
            <Link href={VERIFICATION_PRODUCT_COPY.pricingHref} className={MARKETING_HERO_SECONDARY_CTA_CLASS}>
              {VERIFICATION_PRODUCT_COPY.pricingCta}
            </Link>
          </>
        }
      >
        <p>{VERIFICATION_PRODUCT_COPY.lead}</p>
        <p>{VERIFICATION_PRODUCT_COPY.body}</p>
      </MarketingDirectoryHero>

      <section id="platform" className={`${MARKETING_SHELL} pt-10 sm:pt-14`}>
        <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="flex min-h-0 flex-col lg:col-span-5">
            <div className="nocturne-surface flex h-full flex-col justify-center p-7 sm:p-10">
              <SectionHeading
                eyebrow={VERIFICATION_PLATFORM_COPY.eyebrow}
                title={VERIFICATION_PLATFORM_COPY.title}
              />
              <p className="mt-5 text-base leading-[1.7] text-[#a8a298]">
                {VERIFICATION_PLATFORM_COPY.p1}
              </p>
              <p className="mt-4 text-sm leading-[1.7] text-[#8d877d] sm:text-[15px]">
                {VERIFICATION_PLATFORM_COPY.p2}
              </p>
            </div>
          </div>
          <div
            className="nocturne-artifact flex min-h-0 flex-col lg:col-span-7"
            data-landing-knowledge-visual
          >
            <div className={`${MARKETING_MEDIA_STAGE_CLASS} ${MARKETING_MEDIA_FILL_CLASS}`}>
              <Image
                src={VERIFICATION_PLATFORM_COPY.imageSrc}
                alt={VERIFICATION_PLATFORM_COPY.imageAlt}
                fill
                className={`object-contain p-4 ${MARKETING_MEDIA_FILL_CLASS}`}
                sizes="(max-width: 1024px) 100vw, 60vw"
                priority
              />
            </div>
            <div className="border-t border-[#f2efe9]/[0.08] bg-[#141311]/92 px-6 py-4">
              <p className="text-xs tracking-[0.08em] text-[#8d877d]">
                {VERIFICATION_PLATFORM_COPY.visualCaption}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#a8a298]">
                {VERIFICATION_PLATFORM_COPY.visualBody}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="flow" className={`${MARKETING_SHELL} pt-10 sm:pt-14`} data-verification-flow>
        <div className="nocturne-surface overflow-hidden p-7 sm:p-10 lg:p-12">
          <SectionHeading
            eyebrow={VERIFICATION_FLOW_COPY.eyebrow}
            title={VERIFICATION_FLOW_COPY.title}
          />
          <ol className="mt-8 grid gap-7 md:grid-cols-3">
            {VERIFICATION_FLOW_COPY.steps.map((step, index) => (
              <li key={step.title}>
                <p className="nocturne-kicker">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2.5 text-lg font-medium tracking-[-0.015em] text-[#f2efe9]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-[1.7] text-[#a8a298]">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 border-t border-[#f2efe9]/[0.08] pt-6 text-sm leading-[1.7] text-[#a8a298] sm:text-base">
            {VERIFICATION_FLOW_COPY.aiNote}
          </p>
        </div>
      </section>

      <section id="approach" className={`${MARKETING_SHELL} pb-20 pt-14 sm:pb-28 sm:pt-20`}>
        <SectionHeading
          eyebrow={VERIFICATION_APPROACH_COPY.eyebrow}
          title={VERIFICATION_APPROACH_COPY.title}
        />
        <div className="nocturne-surface mt-8 p-7 text-base leading-[1.75] text-[#a8a298] sm:p-10 lg:p-12 sm:text-[1.0625rem]">
          <p className="max-w-3xl">{VERIFICATION_APPROACH_COPY.p1}</p>
          <p className="mt-5 max-w-3xl">{VERIFICATION_APPROACH_COPY.p2}</p>
          <p className="mt-5 max-w-3xl">{VERIFICATION_APPROACH_COPY.p3}</p>
          <p className="mt-5 max-w-3xl text-[#d8d3ca]" data-landing-epistemic-foraging>
            The session searches for information that reduces uncertainty about what is held. That policy is{" "}
            <Link
              href={VERIFICATION_APPROACH_COPY.foragingHref}
              className="nocturne-link"
            >
              epistemic foraging
            </Link>
            .
          </p>
          <p className="mt-7 text-sm text-[#8d877d]">{VERIFICATION_APPROACH_COPY.related}</p>
          <div className="mt-3.5 flex flex-wrap gap-x-6 gap-y-2.5">
            {VERIFICATION_APPROACH_COPY.relatedLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="nocturne-link inline-flex items-center text-sm font-medium"
              >
                {link.label}
                <ArrowRight className="ml-2 text-[#d2a464]" size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
