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
import { MARKETING_SHELL } from "@/lib/marketing/shell";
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
          className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 pb-16 sm:py-12 sm:pb-20`}
          data-hackathons-grid
        >
          <div className="arch-plate overflow-hidden">
            {AYCL_HACKATHONS.map((event, index) => (
              <Link
                key={event.id}
                href={event.href}
                className={`group grid lg:grid-cols-12 ${
                  index > 0 ? "border-t border-[#111317]/14" : ""
                }`}
                data-hackathon-card={event.id}
              >
                <div className="relative aspect-[16/10] bg-[#ece9e1] lg:col-span-7 lg:aspect-auto lg:min-h-[22rem]">
                  <Image
                    src={event.image}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover object-center transition duration-500 group-hover:scale-[1.015]"
                    sizes="(max-width: 1024px) 100vw, 60vw"
                  />
                  <span className="absolute left-4 top-4 border border-[#111317]/20 bg-[#faf9f6]/95 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-[#111317]">
                    {event.status}
                  </span>
                </div>
                <div className="flex flex-col justify-center border-t border-[#111317]/14 p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-[#1b4fd8]/25 bg-[#1b4fd8]/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-[#1b4fd8]">
                      {event.kind}
                    </span>
                    {event.host ? (
                      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#6c717c]">
                        {event.host}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-4 text-2xl font-medium leading-tight tracking-[-0.025em] text-[#111317] transition group-hover:text-[#1b4fd8]">
                    {event.title}
                  </h2>
                  <p className="mt-3 text-sm leading-[1.65] text-[#4a4e57]">{event.description}</p>
                  <div className="mt-6 flex items-end justify-between gap-3 border-t border-[#111317]/12 pt-4">
                    <div className="space-y-1 font-mono text-[11px] text-[#6c717c]">
                      {event.date ? <p>{event.date}</p> : null}
                      {event.location ? <p>{event.location}</p> : null}
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111317] transition group-hover:text-[#1b4fd8]">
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
