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
        anchorImage="/aesthetics/Greco-futurism/HH_toqAbwAAKiMu.jpeg"
        anchorAlt="Sunlit classical limestone terrace with bronze floor inlay along a red cliff"
        anchorPlate="Plate V · The Protocol"
        anchorCaption="Understanding examined through recorded work against a defined knowledge region."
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
        className="border-t border-[#181715]/10 bg-[#EFEAE0]/55 py-16 sm:py-24"
      >
        <div className={MARKETING_SHELL}>
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow={VERIFICATION_PLATFORM_COPY.eyebrow}
                title={VERIFICATION_PLATFORM_COPY.title}
              />
              <p className="mt-6 text-[16px] leading-[1.7] text-[#4A4640]">
                {VERIFICATION_PLATFORM_COPY.p1}
              </p>
              <p className="mt-4 text-sm leading-[1.7] text-[#787166]">
                {VERIFICATION_PLATFORM_COPY.p2}
              </p>
            </div>
            <div className="lg:col-span-7" data-landing-knowledge-visual>
              <figure>
                <div className={`${MARKETING_MEDIA_STAGE_CLASS} ${MARKETING_MEDIA_FILL_CLASS} p-4 sm:p-6`}>
                  <Image
                    src={VERIFICATION_PLATFORM_COPY.imageSrc}
                    alt={VERIFICATION_PLATFORM_COPY.imageAlt}
                    fill
                    className="object-contain p-3 sm:p-5"
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    priority
                  />
                </div>
                <figcaption className="mt-3 border-t border-[#181715]/12 pt-3">
                  <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                    {VERIFICATION_PLATFORM_COPY.visualCaption}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#787166]">
                    {VERIFICATION_PLATFORM_COPY.visualBody}
                  </p>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section
        id="flow"
        className={`${MARKETING_SHELL} py-16 sm:py-24`}
        data-verification-flow
      >
        <SectionHeading
          eyebrow={VERIFICATION_FLOW_COPY.eyebrow}
          title={VERIFICATION_FLOW_COPY.title}
        />
        <ol className="mt-12 grid gap-10 border-t border-[#181715]/12 pt-10 md:grid-cols-3 md:gap-12">
          {VERIFICATION_FLOW_COPY.steps.map((step, index) => (
            <li key={step.title}>
              <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="font-display mt-3 text-2xl font-normal text-[#181715]">
                {step.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.7] text-[#4A4640]">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 max-w-3xl border-t border-[#181715]/10 pt-6 text-[15px] leading-[1.7] text-[#787166]">
          {VERIFICATION_FLOW_COPY.aiNote}
        </p>
      </section>

      <section
        id="approach"
        className="border-t border-[#181715]/10 bg-[#FAF8F4] py-16 sm:py-24"
      >
        <div className={MARKETING_SHELL}>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow={VERIFICATION_APPROACH_COPY.eyebrow}
                title={VERIFICATION_APPROACH_COPY.title}
              />
            </div>
            <div className="space-y-5 text-[16px] leading-[1.75] text-[#4A4640] lg:col-span-7 lg:pt-8">
              <p>{VERIFICATION_APPROACH_COPY.p1}</p>
              <p>{VERIFICATION_APPROACH_COPY.p2}</p>
              <p>{VERIFICATION_APPROACH_COPY.p3}</p>
              <p data-landing-epistemic-foraging>
                The session searches for information that reduces uncertainty about what is held.
                That policy is{" "}
                <Link
                  href={VERIFICATION_APPROACH_COPY.foragingHref}
                  className="font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32]"
                >
                  epistemic foraging
                </Link>
                .
              </p>
              <p className="pt-2 text-sm text-[#787166]">{VERIFICATION_APPROACH_COPY.related}</p>
              <div className="flex flex-wrap gap-x-6 gap-y-2.5 pt-1">
                {VERIFICATION_APPROACH_COPY.relatedLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex items-center text-sm font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32]"
                  >
                    {link.label}
                    <ArrowRight className="ml-2" size={14} />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
