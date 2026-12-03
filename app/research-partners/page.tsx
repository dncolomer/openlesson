import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import { LandingWash } from "@/components/marketing/landing-heroes";
import { SectionHeading } from "@/components/marketing/MarketingChrome";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { RESEARCH_PARTNERS } from "@/lib/marketing/platform";

export const metadata: Metadata = {
  title: "Research Partners | Uncertain Systems",
  description:
    "Universities and research institutions working with Uncertain Systems on research and pilot studies of process-based assessment.",
};

export default function ResearchPartnersPage() {
  return (
    <main className="relative min-h-screen bg-[#111110] text-[#e8e4dc] selection:bg-[#d2a464]/30 selection:text-[#f2efe9]">
      <LandingWash />
      <LandingNav />
      <section className={`${MARKETING_SHELL} pb-20 pt-10 sm:pb-28 sm:pt-14`}>
        <Link
          href="/"
          className="mb-8 inline-flex items-center text-sm text-[#8d877d] transition hover:text-[#f2efe9]"
        >
          <ArrowLeft className="mr-2" size={14} />
          Back to home
        </Link>
        <SectionHeading
          eyebrow={RESEARCH_PARTNERS.eyebrow}
          title={RESEARCH_PARTNERS.title}
          mark={false}
        />
        <p className="mt-5 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
          {RESEARCH_PARTNERS.lead}
        </p>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {RESEARCH_PARTNERS.partners.map((partner) => (
            <li
              key={partner.name}
              className="nocturne-surface nocturne-surface-hover group flex flex-col overflow-hidden"
            >
              <div className="relative flex h-28 items-center justify-center border-b border-[#f2efe9]/[0.07] bg-[#141311]/90 p-6">
                <Image
                  src={partner.logo}
                  alt={partner.logoAlt}
                  width={160}
                  height={60}
                  className="h-12 w-auto max-w-[140px] object-contain opacity-75 brightness-0 invert transition duration-300 group-hover:opacity-95"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-7">
                <h3 className="text-lg font-medium text-[#f2efe9]">{partner.name}</h3>
                <p className="nocturne-kicker-muted mt-1.5">
                  {partner.country}
                </p>
                <p className="mt-3.5 flex-1 text-sm leading-[1.7] text-[#a8a298]">
                  {partner.description}
                </p>
                <a
                  href={partner.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nocturne-link mt-5 inline-flex items-center text-sm font-medium"
                >
                  Visit website
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <div className="relative z-10">
        <Footer />
      </div>
    </main>
  );
}
