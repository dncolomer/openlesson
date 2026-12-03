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
          actions={<DiscoveryCta location="use_cases_hero" />}
        >
          {USE_CASES_COPY.lead.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </MarketingDirectoryHero>

        <UseCasesGallery items={USE_CASES} />

        <section
          id="start"
          className={`${MARKETING_SHELL} pb-20 pt-10 sm:pb-28 sm:pt-14`}
          data-use-cases-close
          aria-labelledby="use-cases-close-heading"
        >
          <div className="nocturne-surface overflow-hidden p-7 sm:p-10 lg:p-12">
            <p className="nocturne-kicker">{USE_CASES_COPY.closeEyebrow}</p>
            <h2
              id="use-cases-close-heading"
              className="mt-3.5 max-w-3xl text-2xl font-normal tracking-[-0.025em] text-[#f2efe9] sm:text-3xl"
            >
              {USE_CASES_COPY.closeTitle}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
              {USE_CASES_COPY.closeBody}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <DiscoveryCta location="use_cases_close" />
              <div className="flex flex-wrap items-center gap-6 text-sm">
                {USE_CASES_COPY.links.map((link) =>
                  link.href.startsWith("http") ? (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nocturne-link"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="nocturne-link"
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
