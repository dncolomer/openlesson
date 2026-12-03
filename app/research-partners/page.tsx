import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  MarketingPageShell,
  SectionHeading,
} from "@/components/marketing/MarketingChrome";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { RESEARCH_PARTNERS } from "@/lib/marketing/platform";

export const metadata: Metadata = {
  title: "Research Partners | Uncertain Systems",
  description:
    "Universities and research institutions working with Uncertain Systems on research and pilot studies of process-based assessment.",
};

export default function ResearchPartnersPage() {
  return (
    <MarketingPageShell>
      <section className={`${MARKETING_SHELL} pt-8 pb-16 sm:pt-12 sm:pb-20`}>
        <Link
          href="/"
          className="mb-6 inline-flex items-center font-mono text-xs uppercase tracking-[0.14em] text-[#7e91ac] transition hover:text-[#5eb1ff]"
        >
          <ArrowLeft className="mr-2" size={14} />
          Back to home
        </Link>
        <div className="arch-plate p-6 sm:p-8 lg:p-10">
          <SectionHeading
            index="00"
            eyebrow={RESEARCH_PARTNERS.eyebrow}
            title={RESEARCH_PARTNERS.title}
            mark={false}
          />
          <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#a9b7cc] sm:text-base">
            {RESEARCH_PARTNERS.lead}
          </p>
        </div>

        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {RESEARCH_PARTNERS.partners.map((partner, idx) => (
            <li
              key={partner.name}
              className="arch-plate flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#bad2f5]/14 bg-[#0e192b] px-4 py-2">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#5eb1ff]">
                  {String(idx + 1).padStart(2, "0")} · {partner.shortName}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7e91ac]">
                  {partner.country}
                </span>
              </div>
              <div className="relative flex h-28 items-center justify-center border-b border-[#bad2f5]/14 bg-[#070d18]/70 p-6">
                <Image
                  src={partner.logo}
                  alt={partner.logoAlt}
                  width={160}
                  height={60}
                  className="h-12 w-auto max-w-[140px] object-contain brightness-0 invert opacity-85"
                />
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h2 className="text-lg font-medium tracking-[-0.02em] text-[#eef2f8]">
                  {partner.name}
                </h2>
                <p className="mt-2.5 flex-1 text-sm leading-[1.65] text-[#a9b7cc]">
                  {partner.description}
                </p>
                <a
                  href={partner.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center font-mono text-xs uppercase tracking-[0.12em] text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                >
                  Visit website
                  <ArrowRight className="ml-1.5" size={13} />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </MarketingPageShell>
  );
}
