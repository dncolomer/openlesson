"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  ArchitecturalPlate,
  SectionHeading,
} from "@/components/marketing/MarketingChrome";
import { TrackedCtaLink } from "@/components/TrackedCtaLink";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MARKETING_HERO_SECONDARY_CTA_CLASS,
} from "@/components/marketing/MarketingDirectoryHero";
import {
  LANDING_HERO_COPY,
  LANDING_HERO_STILL,
  LANDING_HERO_STILL_ALT,
  LANDING_USES,
} from "@/lib/marketing/landing-variants";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import {
  PLATFORM_CORE,
  PLATFORM_OUTCOMES,
  PLATFORM_PROOF,
  RESEARCH_PARTNERS_PATH,
} from "@/lib/marketing/platform";

export const LANDING_ARCHITECTURAL_PLATE =
  "/aesthetics/Greco-futurism/HHnTrgVaQAAP-_3.jpeg" as const;

function UseLink({
  href,
  label,
  location,
}: {
  href: string;
  label: string;
  location: string;
}) {
  return (
    <TrackedCtaLink
      href={href}
      label={label}
      location={location}
      page="/"
      className="mt-4 inline-flex items-center text-sm font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
    >
      {label}
      <ArrowRight className="ml-2" size={14} />
    </TrackedCtaLink>
  );
}

/** Architectural Grid hero: Swiss typographic lead + Greco-futuristic plate + framed Work canvas diagram. */
export function LandingHeroEditorial({
  location = "landing_layers",
}: {
  location?: string;
}) {
  const copy = LANDING_HERO_COPY;
  const primaryProduct = LANDING_USES[0];

  return (
    <section
      className={`${MARKETING_SHELL} pt-6 pb-8 sm:pt-10 sm:pb-12`}
      data-home-hero
      data-home-hero-editorial
    >
      <div className="arch-plate overflow-hidden" data-home-layers>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#bad2f5]/14 bg-[#0b1424] px-5 py-2.5 sm:px-8">
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#eef2f8]">
            <span className="h-1.5 w-1.5 bg-[#5eb1ff]" aria-hidden />
            00 · {copy.eyebrow}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7e91ac]">
            UNCERTAIN SYSTEMS · OPEN-STACK VERIFICATION
          </span>
        </div>

        <div className="grid lg:grid-cols-12">
          <div className="flex min-w-0 flex-col justify-between p-5 sm:p-8 lg:col-span-7 lg:p-10">
            <div>
              <h1 className="max-w-2xl text-[1.85rem] font-medium leading-[1.05] tracking-[-0.035em] text-[#eef2f8] sm:text-5xl lg:text-[3.5rem]">
                {copy.h1}
              </h1>
              <div className="mt-6 max-w-2xl space-y-4 text-[15px] leading-[1.68] text-[#a9b7cc] sm:text-[17px]">
                <p>{copy.p1}</p>
                <p>{copy.p2}</p>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <TrackedCtaLink
                href={primaryProduct.href}
                label={primaryProduct.cta}
                location={location}
                page="/"
                className={MARKETING_HERO_PRIMARY_CTA_CLASS}
              >
                {primaryProduct.cta}
                <ArrowRight size={15} />
              </TrackedCtaLink>
              <Link href={PLATFORM_OUTCOMES.moreHref} className={MARKETING_HERO_SECONDARY_CTA_CLASS}>
                {PLATFORM_OUTCOMES.moreCta}
              </Link>
            </div>
          </div>

          <div className="min-w-0 border-t border-[#bad2f5]/14 bg-[#070d18]/70 p-5 sm:p-6 lg:col-span-5 lg:border-t-0 lg:border-l">
            <ArchitecturalPlate
              plateNumber="PLATE I"
              label="CLASSICAL COLONNADE · GRECO-FUTURISM"
              src={LANDING_ARCHITECTURAL_PLATE}
              alt="Sunlit classical marble colonnade with inlaid geometric stone floor and Mediterranean pines"
              aspectClass="aspect-[4/3]"
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              caption="Structure, proportion, and observable reasoning."
            />
          </div>
        </div>

        <div className="grid border-t border-[#bad2f5]/14 lg:grid-cols-12">
          <div className="min-w-0 bg-[#081123] lg:col-span-8">
            <div className="flex items-center justify-between border-b border-[#bad2f5]/14 px-5 py-2.5">
              <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#eef2f8]">
                <span className="h-1.5 w-1.5 bg-[#5eb1ff]" aria-hidden />
                FIG. 01 · WORK CANVAS
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7e91ac]">
                ANNOTATED PROCESS TRACE
              </span>
            </div>
            <div className="relative aspect-video w-full">
              <Image
                src={LANDING_HERO_STILL}
                alt={LANDING_HERO_STILL_ALT}
                fill
                unoptimized
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 66vw"
                priority
              />
            </div>
          </div>

          <ol className="grid border-t border-[#bad2f5]/14 bg-[#0b1424] md:grid-cols-1 lg:col-span-4 lg:border-t-0 lg:border-l">
            {LANDING_USES.map((product, index) => (
              <li
                key={product.href}
                className="flex flex-col justify-center p-6 sm:p-8"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5eb1ff]">
                  {String(index + 1).padStart(2, "0")} · {product.eyebrow}
                </p>
                <h2 className="mt-2.5 text-2xl font-medium tracking-[-0.025em] text-[#eef2f8]">
                  {product.name}
                </h2>
                <p className="mt-3 text-[15px] leading-[1.65] text-[#a9b7cc]">
                  {product.dek}
                </p>
                <UseLink href={product.href} label={product.cta} location={location} />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function LandingCoreSection() {
  return (
    <section
      className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-12 sm:py-16`}
      data-home-core
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6" data-home-core-visual>
          <ArchitecturalPlate
            plateNumber="FIG. 02"
            label="2D PROJECTION · ILLUSTRATIVE"
            src={PLATFORM_CORE.imageSrc}
            alt={PLATFORM_CORE.imageAlt}
            aspectClass="aspect-[16/10]"
            fit="contain"
            darkMat
            caption={PLATFORM_CORE.visualCaption}
            sizes="(max-width: 1024px) 100vw, 48vw"
            className="h-full"
          />
        </div>
        <div className="arch-plate flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 lg:p-10">
          <SectionHeading
            index="01"
            eyebrow={PLATFORM_CORE.eyebrow}
            title={PLATFORM_CORE.title}
            mark={false}
          />
          <p className="mt-5 text-[15px] leading-[1.68] text-[#a9b7cc] sm:text-base">
            {PLATFORM_CORE.p1}
          </p>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#a9b7cc] sm:text-base">
            {PLATFORM_CORE.p2}
          </p>
          <div className="mt-6 border-t border-[#bad2f5]/14 pt-5">
            <Link
              href={PLATFORM_CORE.scienceHref}
              className="inline-flex items-center text-sm font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
            >
              {PLATFORM_CORE.scienceLabel}
              <ArrowRight className="ml-2" size={14} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingOutcomesSection() {
  return (
    <section
      className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-12 sm:py-16`}
      data-home-outcomes
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading
            index="02"
            eyebrow={PLATFORM_OUTCOMES.eyebrow}
            title={PLATFORM_OUTCOMES.title}
            mark={false}
          />
          <p className="mt-4 text-[15px] leading-[1.65] text-[#a9b7cc]">
            {PLATFORM_OUTCOMES.lead}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row" data-home-cta>
            <TrackedCtaLink
              href={PLATFORM_OUTCOMES.ctaHref}
              label={PLATFORM_OUTCOMES.cta}
              location="landing_outcomes"
              page="/"
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {PLATFORM_OUTCOMES.cta}
              <ArrowRight size={15} />
            </TrackedCtaLink>
            <Link href={PLATFORM_OUTCOMES.moreHref} className={MARKETING_HERO_SECONDARY_CTA_CLASS}>
              {PLATFORM_OUTCOMES.moreCta}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-8">
          <ul className="arch-plate grid divide-y divide-[#bad2f5]/14 xl:grid-cols-3 xl:divide-x xl:divide-y-0">
            {PLATFORM_OUTCOMES.items.map((item, idx) => (
              <li key={item.name} className="flex min-w-0 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5eb1ff]">
                    02.{idx + 1} · {item.eyebrow}
                  </p>
                  <h3 className="mt-3 text-xl font-medium leading-snug tracking-[-0.02em] text-[#eef2f8]">
                    {item.name}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.65] text-[#a9b7cc]">{item.body}</p>
                </div>
                {item.href && item.hrefLabel ? (
                  <Link
                    href={item.href}
                    className="mt-6 inline-flex items-center text-sm font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                  >
                    {item.hrefLabel}
                    <ArrowRight className="ml-2" size={14} />
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function LandingProofSection() {
  return (
    <section
      className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-12 pb-16 sm:py-16 sm:pb-20`}
      data-home-proof
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <SectionHeading
          index="03"
          eyebrow={PLATFORM_PROOF.eyebrow}
          title={PLATFORM_PROOF.title}
          mark={false}
        />
        <Link
          href={RESEARCH_PARTNERS_PATH}
          className="inline-flex items-center font-mono text-xs uppercase tracking-[0.14em] text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
        >
          All research partners
          <ArrowRight className="ml-2" size={13} />
        </Link>
      </div>

      <ul className="mt-8 grid gap-4 xl:grid-cols-2">
        {PLATFORM_PROOF.items.map((item, idx) => (
          <li
            key={item.name}
            className="arch-plate flex min-h-[7rem] min-w-0 flex-row overflow-hidden"
          >
            <div className="relative w-28 shrink-0 self-stretch border-r border-[#bad2f5]/14 bg-[#0e192b] sm:w-36">
              <div className="absolute inset-4 sm:inset-5">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  className="object-contain brightness-0 invert opacity-85"
                  sizes="144px"
                />
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-4 sm:px-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7e91ac]">
                03.{idx + 1} · {item.eyebrow}
              </p>
              <h3 className="mt-1.5 text-base font-medium tracking-[-0.015em] text-[#eef2f8] sm:text-lg">
                {item.name}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#a9b7cc]">{item.body}</p>
              {item.href && item.hrefLabel ? (
                <a
                  href={item.href}
                  {...(item.href.startsWith("http")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="mt-2.5 inline-flex items-center font-mono text-xs text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                >
                  {item.hrefLabel}
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
