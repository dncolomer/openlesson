import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import { MarketingDirectoryHero } from "@/components/marketing/MarketingDirectoryHero";
import { AYCL_HACKATHONS, isExternalEventHref } from "@/lib/marketing/hackathons";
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

function EventCardBody({ event }: { event: (typeof AYCL_HACKATHONS)[number] }) {
  return (
    <>
      <div className="arch-media-wash relative aspect-[16/10] bg-[#16191f] lg:col-span-7 lg:aspect-auto lg:min-h-[22rem]">
        <Image
          src={event.image}
          alt=""
          fill
          unoptimized
          className="object-cover object-center transition duration-500 group-hover:scale-[1.015]"
          sizes="(max-width: 1024px) 100vw, 60vw"
        />
        <span className="absolute left-4 top-4 z-[2] border border-[#e8eaee]/25 bg-[#0a0c10]/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-[#e8eaee]">
          {event.status}
        </span>
      </div>
      <div className="flex flex-col justify-center border-t border-[#e8eaee]/10 p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l">
        <div className="flex flex-wrap items-center gap-2">
          <span className="border border-[#7fa6d6]/35 bg-[#7fa6d6]/[0.1] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-[#7fa6d6]">
            {event.kind}
          </span>
          {event.host ? (
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#7a838f]">
              {event.host}
            </span>
          ) : null}
        </div>
        <h2 className="mt-4 text-2xl font-medium leading-tight tracking-[-0.025em] text-[#e8eaee] transition group-hover:text-[#9bbbe2]">
          {event.title}
        </h2>
        <p className="mt-3 text-sm leading-[1.65] text-[#9aa3b0]">{event.description}</p>
        <div className="mt-6 flex items-end justify-between gap-3 border-t border-[#e8eaee]/12 pt-4">
          <div className="space-y-1 font-mono text-[11px] text-[#7a838f]">
            {event.date ? <p>{event.date}</p> : null}
            {event.location ? <p>{event.location}</p> : null}
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e8eaee] transition group-hover:text-[#9bbbe2]">
            View event
            <ArrowRight
              size={14}
              className="transition group-hover:translate-x-0.5"
            />
          </span>
        </div>
      </div>
    </>
  );
}

function EventCard({ event }: { event: (typeof AYCL_HACKATHONS)[number] }) {
  const className =
    "group arch-plate grid overflow-hidden lg:grid-cols-12";
  const body: ReactNode = <EventCardBody event={event} />;
  const isExternal = isExternalEventHref(event.href);

  if (isExternal) {
    return (
      <a
        href={event.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        data-hackathon-card={event.id}
      >
        {body}
      </a>
    );
  }

  return (
    <Link href={event.href} className={className} data-hackathon-card={event.id}>
      {body}
    </Link>
  );
}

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
          className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-10 pb-16 sm:py-12 sm:pb-20`}
          data-hackathons-grid
        >
          <div className="flex flex-col gap-8 sm:gap-10">
            {AYCL_HACKATHONS.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      </div>
    </MarketingPageShell>
  );
}
