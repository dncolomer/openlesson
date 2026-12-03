import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MarketingDirectoryHero,
} from "@/components/marketing/MarketingDirectoryHero";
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

        <div data-use-cases-list>
          {USE_CASES.map((item, index) => (
            <section
              key={item.id}
              id={item.id}
              className={`${MARKETING_SHELL} pt-3`}
              data-use-case={item.id}
              aria-labelledby={`use-case-${item.id}-heading`}
            >
              <article className="console-copy overflow-hidden">
                <div className="border-b border-zinc-800/90 p-5 sm:p-6 lg:p-7">
                  <p className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">
                    {String(index + 1).padStart(2, "0")} · {item.eyebrow}
                  </p>
                  <h2
                    id={`use-case-${item.id}-heading`}
                    className="mt-3 max-w-4xl text-2xl font-medium tracking-[-0.8px] text-white sm:text-3xl"
                  >
                    {item.title}
                  </h2>
                  <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                    {item.summary}
                  </p>
                  {item.deckHref || item.walkthroughHref ? (
                    <p className="mt-3 flex max-w-3xl flex-wrap items-center gap-5 text-sm leading-relaxed text-zinc-400 sm:text-base">
                      {item.deckHref && item.deckLabel ? (
                        <a
                          href={item.deckHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-white"
                        >
                          {item.deckLabel}
                        </a>
                      ) : null}
                      {item.walkthroughHref && item.walkthroughLabel ? (
                        <a
                          href={item.walkthroughHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-white"
                        >
                          {item.walkthroughLabel}
                        </a>
                      ) : null}
                    </p>
                  ) : null}
                </div>

                <div
                  className="border-b border-zinc-800/90 p-4 sm:p-6 lg:p-7"
                  data-use-case-video
                  data-console-media
                >
                  <div className="relative aspect-video w-full overflow-hidden border border-zinc-800 bg-black">
                    <iframe
                      src={item.videoEmbedUrl}
                      title={item.videoTitle}
                      loading="lazy"
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                  <div className="mt-3 flex justify-end">
                    <a
                      href={item.videoWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition hover:text-white"
                    >
                      Watch on YouTube
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2">
                  {item.details.map((detail, detailIndex) => (
                    <div
                      key={detail.label}
                      className={`p-5 sm:p-6 lg:p-7 ${
                        detailIndex > 0 ? "border-t border-zinc-800/90" : ""
                      } ${detailIndex === 1 ? "sm:border-t-0" : ""} ${
                        detailIndex % 2 === 1 ? "sm:border-l sm:border-zinc-800/90" : ""
                      }`}
                    >
                      <h3 className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-400">
                        {detail.label}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                        {detail.body}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </section>
          ))}
        </div>

        <section
          id="start"
          className={`${MARKETING_SHELL} pb-12 pt-3 sm:pb-14`}
          data-use-cases-close
          aria-labelledby="use-cases-close-heading"
        >
          <div className="console-copy overflow-hidden p-5 sm:p-6 lg:p-7">
            <p className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">
              {USE_CASES_COPY.closeEyebrow}
            </p>
            <h2
              id="use-cases-close-heading"
              className="mt-3 max-w-4xl text-2xl font-medium tracking-[-0.8px] text-white sm:text-3xl"
            >
              {USE_CASES_COPY.closeTitle}
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-400 sm:text-base">
              {USE_CASES_COPY.closeBody}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <DiscoveryCta location="use_cases_close" />
              <div className="flex flex-wrap items-center gap-5 text-sm">
                {USE_CASES_COPY.links.map((link) =>
                  link.href.startsWith("http") ? (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-white"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-white"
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
