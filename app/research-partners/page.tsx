import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { MarketingPageShell, SectionHeading } from "@/components/marketing/MarketingChrome";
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
      <section className={`${MARKETING_SHELL} pb-20 pt-12 sm:pb-28 sm:pt-16`}>
        <Link
          href="/"
          className="mb-8 inline-flex items-center text-sm text-[#787166] transition hover:text-[#181715]"
        >
          <ArrowLeft className="mr-2" size={14} />
          Back to home
        </Link>
        <SectionHeading
          eyebrow={RESEARCH_PARTNERS.eyebrow}
          title={RESEARCH_PARTNERS.title}
          mark={false}
        />
        <p className="mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#4A4640] sm:text-[17px]">
          {RESEARCH_PARTNERS.lead}
        </p>

        <ul className="mt-14 grid gap-x-10 gap-y-12 border-t border-[#181715]/12 pt-12 sm:grid-cols-2 lg:grid-cols-3">
          {RESEARCH_PARTNERS.partners.map((partner) => (
            <li
              key={partner.name}
              className="flex flex-col border-b border-[#181715]/12 pb-8"
            >
              <div className="relative flex h-20 items-center justify-start bg-[#EFEAE0] px-6">
                <Image
                  src={partner.logo}
                  alt={partner.logoAlt}
                  width={160}
                  height={60}
                  className="h-10 w-auto max-w-[130px] object-contain brightness-0 opacity-80"
                />
              </div>
              <div className="mt-5 flex flex-1 flex-col">
                <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                  {partner.country}
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-normal text-[#181715]">
                  {partner.name}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-[1.7] text-[#4A4640]">
                  {partner.description}
                </p>
                <a
                  href={partner.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center text-sm font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32]"
                >
                  Visit website
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </MarketingPageShell>
  );
}
