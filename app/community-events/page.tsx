import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import { MarketingDirectoryHero } from "@/components/marketing/MarketingDirectoryHero";
import { AYCL_HACKATHONS } from "@/lib/marketing/hackathons";
import {
  COMMUNITY_EVENTS_COPY,
  COMMUNITY_EVENTS_DIRECTORY,
} from "@/lib/marketing/projects";
import { MARKETING_MEDIA_FILL_CLASS, MARKETING_MEDIA_STAGE_CLASS, MARKETING_SHELL } from "@/lib/marketing/shell";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: "https://uncertain.systems/community-events",
});

export const metadata: Metadata = {
  title: "Community Events · Projects & Community",
  description:
    "In-person and online community events where curious people learn frontier knowledge by doing — lectures, mentors, teams, and demos.",
  alternates: {
    canonical: "https://uncertain.systems/community-events",
  },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

export default function CommunityEventsPage() {
  return (
    <MarketingPageShell>
      <div data-hackathons-page>
        <MarketingDirectoryHero
          eyebrows={[COMMUNITY_EVENTS_COPY.eyebrow]}
          title={COMMUNITY_EVENTS_COPY.title}
          directoryEyebrow={COMMUNITY_EVENTS_COPY.directoryEyebrow}
          directoryTitle={COMMUNITY_EVENTS_COPY.directoryTitle}
          directoryLead={COMMUNITY_EVENTS_COPY.directoryLead}
          links={COMMUNITY_EVENTS_DIRECTORY}
          marker="community-events"
        >
          <p>{COMMUNITY_EVENTS_COPY.lead}</p>
        </MarketingDirectoryHero>

        <section
          className="border-t border-[#181715]/10 py-14 sm:py-20"
          data-hackathons-grid
        >
          <div className={`${MARKETING_SHELL} divide-y divide-[#181715]/12`}>
            {AYCL_HACKATHONS.map((event) => (
              <Link
                key={event.id}
                href={event.href}
                className="group grid gap-8 py-12 first:pt-0 lg:grid-cols-12 lg:items-center lg:gap-12"
                data-hackathon-card={event.id}
              >
                <div
                  className={`relative overflow-hidden ${MARKETING_MEDIA_STAGE_CLASS} ${MARKETING_MEDIA_FILL_CLASS} lg:col-span-7`}
                >
                  <Image
                    src={event.image}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover object-center transition duration-500 group-hover:scale-[1.02]"
                    sizes="(max-width: 1024px) 100vw, 60vw"
                  />
                  <span className="font-mono-editorial absolute left-4 top-4 bg-[#FAF8F4]/95 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-[#181715]">
                    {event.status}
                  </span>
                </div>
                <div className="flex flex-col justify-center lg:col-span-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                      {event.kind}
                    </span>
                    {event.host ? (
                      <span className="font-mono-editorial text-[10px] uppercase tracking-[0.18em] text-[#787166]">
                        · {event.host}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="font-display mt-3 text-3xl font-normal leading-tight text-[#181715] transition-colors group-hover:text-[#8C4F32] sm:text-4xl">
                    {event.title}
                  </h2>
                  <p className="mt-4 text-[15px] leading-[1.7] text-[#4A4640]">
                    {event.description}
                  </p>
                  <div className="mt-6 flex items-end justify-between gap-4 border-t border-[#181715]/10 pt-5">
                    <div className="space-y-1 text-xs text-[#787166]">
                      {event.date ? <p>{event.date}</p> : null}
                      {event.location ? <p>{event.location}</p> : null}
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 group-hover:text-[#8C4F32]">
                      View event
                      <ArrowRight
                        size={14}
                        className="transition group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </MarketingPageShell>
  );
}
