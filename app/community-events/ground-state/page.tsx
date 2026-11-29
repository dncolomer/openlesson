import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import { ThermosynthesisPage } from "@/components/community-events/ThermosynthesisPage";
import { THERMOSYNTHESIS } from "@/lib/marketing/thermosynthesis";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: "https://uncertain.systems/community-events/ground-state",
});

export const metadata: Metadata = {
  title: `${THERMOSYNTHESIS.name} · Community Events`,
  description: `A thermodynamic computing gathering at ${THERMOSYNTHESIS.venueLine}. ${THERMOSYNTHESIS.dateStatus}.`,
  alternates: {
    canonical: "https://uncertain.systems/community-events/ground-state",
  },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

export default function GroundStateEventPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5]" data-ground-state-page>
      <LandingNav />
      <nav
        aria-label="Breadcrumb"
        className="mx-auto max-w-[1100px] px-4 pt-5 text-xs text-zinc-500 sm:px-8 sm:pt-6"
      >
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="transition hover:text-white">
              Home
            </Link>
          </li>
          <li className="text-zinc-700">/</li>
          <li>
            <Link href="/community-events" className="transition hover:text-white">
              Community Events
            </Link>
          </li>
          <li className="text-zinc-700">/</li>
          <li className="text-zinc-300">{THERMOSYNTHESIS.name}</li>
        </ol>
      </nav>
      <ThermosynthesisPage showPastEvents={false} />
      <Footer />
    </div>
  );
}
