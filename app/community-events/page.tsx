import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import { ThermosynthesisPage } from "@/components/community-events/ThermosynthesisPage";
import { THERMOSYNTHESIS } from "@/lib/marketing/thermosynthesis";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: "https://uncertain.systems/community-events",
});

export const metadata: Metadata = {
  title: `${THERMOSYNTHESIS.name} · Community Events`,
  description: `A thermodynamic computing gathering at ${THERMOSYNTHESIS.venueLine}. ${THERMOSYNTHESIS.dateStatus}.`,
  alternates: {
    canonical: "https://uncertain.systems/community-events",
  },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

export default function CommunityEventsPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5]" data-hackathons-page>
      <LandingNav />
      <ThermosynthesisPage showPastEvents />
      <Footer />
    </div>
  );
}
