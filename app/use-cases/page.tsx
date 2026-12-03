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
      <ArrowRight size={15} />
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
          plate={{
            plateNumber: "PLATE II",
            label: "WALKWAY · GRECO-FUTURISM",
            src: "/aesthetics/Greco-futurism/HH_toqAbwAAKiMu.jpeg",
            alt: "Classical limestone terrace with geometric brass inlays overlooking mountain cliffs",
          }}
          actions={<DiscoveryCta location="use_cases_hero" />}
        >
          {USE_CASES_COPY.lead.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </MarketingDirectoryHero>

        <UseCasesGallery items={USE_CASES} />

        <section
          id="start"
          className={`${MARKETING_SHELL} py-12 pb-16 sm:py-14 sm:pb-20`}
          data-use-cases-close
          aria-labelledby="use-cases-close-heading"
        >
          <div className="arch-plate overflow-hidden p-6 sm:p-8 lg:p-10">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5eb1ff]">
              06 · {USE_CASES_COPY.closeEyebrow}
            </p>
            <h2
              id="use-cases-close-heading"
              className="mt-3 max-w-3xl text-2xl font-medium tracking-[-0.025em] text-[#eef2f8] sm:text-3xl"
            >
              {USE_CASES_COPY.closeTitle}
            </h2>
            <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#a9b7cc] sm:text-base">
              {USE_CASES_COPY.closeBody}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-6 border-t border-[#bad2f5]/14 pt-6">
              <DiscoveryCta location="use_cases_close" />
              <div className="flex flex-wrap items-center gap-5 text-sm">
                {USE_CASES_COPY.links.map((link) =>
                  link.href.startsWith("http") ? (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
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
