import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MarketingDirectoryHero,
} from "@/components/marketing/MarketingDirectoryHero";
import { UseCasesGallery } from "@/components/marketing/UseCasesGallery";
import { TrackedCtaLink } from "@/components/TrackedCtaLink";
import {
  USE_CASES,
  USE_CASES_COPY,
  USE_CASES_DIRECTORY,
  USE_CASES_PATH,
} from "@/lib/marketing/use-cases";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: `https://uncertain.systems${USE_CASES_PATH}`,
});

export const metadata: Metadata = {
  title: "Use cases",
  description: USE_CASES_COPY.lead[1],
  alternates: { canonical: `https://uncertain.systems${USE_CASES_PATH}` },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

function DiscoveryCta({ location }: { location: string }) {
  return (
    <TrackedCtaLink
      href={USE_CASES_COPY.closeHref}
      label={USE_CASES_COPY.closeCta}
      location={location}
      page={USE_CASES_PATH}
      className={MARKETING_HERO_PRIMARY_CTA_CLASS}
    >
      {USE_CASES_COPY.closeCta}
      <ArrowRight className="ml-2" size={16} />
    </TrackedCtaLink>
  );
}

export default function UseCasesPage() {
  return (
    <MarketingPageShell>
      <div data-use-cases-page>
        <MarketingDirectoryHero
          data-use-cases-hero
          eyebrows={[USE_CASES_COPY.eyebrow]}
          title={USE_CASES_COPY.title}
          directoryEyebrow={USE_CASES_COPY.directoryEyebrow}
          directoryTitle={USE_CASES_COPY.directoryTitle}
          directoryLead={USE_CASES_COPY.directoryLead}
          links={USE_CASES_DIRECTORY}
          marker="use-cases"
          anchorImage="/aesthetics/Greco-futurism/HHnTrgVaQAAP-_3.jpeg"
          anchorAlt="Sunlit classical marble colonnade with bronze geometric wall inlays and Mediterranean pines"
          anchorPlate="Plate II · Applied Studies"
          anchorCaption="Five walkthroughs across higher education, academies, technical hiring, and AI tutors."
          actions={<DiscoveryCta location="use_cases_hero" />}
        >
          {USE_CASES_COPY.lead.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </MarketingDirectoryHero>

        <UseCasesGallery items={USE_CASES} />

        <section
          id="start"
          className="border-t border-[#181715]/10 bg-[#EFEAE0]/55 py-16 sm:py-24"
          data-use-cases-close
          aria-labelledby="use-cases-close-heading"
        >
          <div className={MARKETING_SHELL}>
            <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
              {USE_CASES_COPY.closeEyebrow}
            </p>
            <h2
              id="use-cases-close-heading"
              className="font-display mt-3 max-w-3xl text-3xl font-normal leading-[1.1] tracking-[-0.015em] text-[#181715] sm:text-4xl lg:text-[2.75rem]"
            >
              {USE_CASES_COPY.closeTitle}
            </h2>
            <p className="mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#4A4640]">
              {USE_CASES_COPY.closeBody}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <DiscoveryCta location="use_cases_close" />
              <div className="flex flex-wrap items-center gap-6 text-sm">
                {USE_CASES_COPY.links.map((link) =>
                  link.href.startsWith("http") ? (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4A4640] underline decoration-[#181715]/25 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="text-[#4A4640] underline decoration-[#181715]/25 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
                    >
                      {link.label}
                    </Link>
                  ),
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </MarketingPageShell>
  );
}
