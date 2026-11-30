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
    <main className="relative min-h-screen border border-white/40 bg-[#0e1c2c] text-zinc-200 selection:bg-zinc-700">
      <LandingWash />
      <LandingNav />
      <section className={`${MARKETING_SHELL} pb-12 pt-8 sm:pb-16 sm:pt-12`}>
        <Link
          href="/"
          className="mb-6 inline-flex items-center text-sm text-zinc-500 transition hover:text-zinc-300"
        >
          <ArrowLeft className="mr-2" size={14} />
          Back to home
        </Link>
        <SectionHeading
          eyebrow={RESEARCH_PARTNERS.eyebrow}
          title={RESEARCH_PARTNERS.title}
          mark={false}
        />
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          {RESEARCH_PARTNERS.lead}
        </p>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {RESEARCH_PARTNERS.partners.map((partner) => (
            <li
              key={partner.name}
              className="console-copy flex flex-col overflow-hidden"
            >
              <div className="relative flex h-24 items-center justify-center bg-black/50 p-6">
                <Image
                  src={partner.logo}
                  alt={partner.logoAlt}
                  width={160}
                  height={60}
                  className="h-12 w-auto max-w-[140px] object-contain brightness-0 invert opacity-80"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-medium text-white">{partner.name}</h3>
                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {partner.country}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">
                  {partner.description}
                </p>
                <a
                  href={partner.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center text-sm font-medium text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-white hover:decoration-zinc-500"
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
