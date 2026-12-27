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
  MarketingDirectoryHero,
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
      className="mt-4 inline-flex items-center text-sm font-medium text-[#e8eaee] underline decoration-[#e8eaee]/35 underline-offset-4 transition hover:text-[#9bbbe2] hover:decoration-[#9bbbe2]"
    >
      {label}
      <ArrowRight className="ml-2" size={14} />
    </TrackedCtaLink>
  );
}

/** Platform block as a directory hero; Work canvas is a separate section below. */
export function LandingHeroEditorial({
  location = "landing_layers",
}: {
  location?: string;
}) {
  const copy = LANDING_HERO_COPY;
  const primaryProduct = LANDING_USES[0];

  return (
    <>
      <MarketingDirectoryHero
        data-home-hero
        data-home-hero-editorial
        eyebrows={[copy.eyebrow]}
        title={copy.h1}
        directoryEyebrow={primaryProduct.eyebrow}
        directoryTitle={primaryProduct.name}
        directoryLead={primaryProduct.dek}
        links={LANDING_USES.map((product) => ({
          href: product.href,
          label: product.cta,
          hint: product.eyebrow,
        }))}
        marker="home-platform"
        plate={{
          src: LANDING_ARCHITECTURAL_PLATE,
          alt: "Sunlit classical marble colonnade with inlaid geometric stone floor and Mediterranean pines",
        }}
        actions={
          <>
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
          </>
        }
      >
        <p>{copy.p1}</p>
        <p>{copy.p2}</p>
      </MarketingDirectoryHero>

      <section
        className={`${MARKETING_SHELL} pt-10 pb-4 sm:pt-14 sm:pb-6`}
        data-home-work-canvas
        aria-labelledby="home-work-canvas-heading"
      >
        <div className="arch-plate overflow-hidden" data-home-layers>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eaee]/10 bg-[#12151b] px-5 py-2.5 sm:px-8">
            <span className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#e8eaee]">
              <span className="h-1.5 w-1.5 bg-[#7fa6d6]" aria-hidden />
              WORK CANVAS
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7a838f]">
              ANNOTATED PROCESS TRACE
            </span>
          </div>

          <div className="grid lg:grid-cols-12">
            <div className="min-w-0 bg-[#0a0c10] lg:col-span-8">
              <h2 id="home-work-canvas-heading" className="sr-only">
                Work canvas
              </h2>
              <div className="relative aspect-video w-full bg-[#0a0c10]">
                <Image
                  src={LANDING_HERO_STILL}
                  alt={LANDING_HERO_STILL_ALT}
                  fill
                  unoptimized
                  className="object-contain object-center"
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  priority
                />
              </div>
            </div>

            <ol className="grid border-t border-[#e8eaee]/10 bg-[#12151b] md:grid-cols-1 lg:col-span-4 lg:border-t-0 lg:border-l">
              {LANDING_USES.map((product, index) => (
                <li key={product.href} className="flex flex-col justify-center p-6 sm:p-8">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7fa6d6]">
                    {String(index + 1).padStart(2, "0")} · {product.eyebrow}
                  </p>
                  <h3 className="mt-2.5 text-2xl font-medium tracking-[-0.025em] text-[#e8eaee]">
                    {product.name}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.65] text-[#9aa3b0]">{product.dek}</p>
                  <UseLink href={product.href} label={product.cta} location={location} />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}

export function LandingCoreSection() {
  return (
    <section
      className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 sm:py-16`}
      data-home-core
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6" data-home-core-visual>
          <ArchitecturalPlate
            src={PLATFORM_CORE.imageSrc}
            alt={PLATFORM_CORE.imageAlt}
            aspectClass="aspect-video"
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
          <p className="mt-5 text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
            {PLATFORM_CORE.p1}
          </p>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
            {PLATFORM_CORE.p2}
          </p>
          <div className="mt-6 border-t border-[#e8eaee]/10 pt-5">
            <Link
              href={PLATFORM_CORE.scienceHref}
              className="inline-flex items-center text-sm font-medium text-[#e8eaee] underline decoration-[#e8eaee]/35 underline-offset-4 transition hover:text-[#9bbbe2] hover:decoration-[#9bbbe2]"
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
      className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 sm:py-16`}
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
          <p className="mt-4 text-[15px] leading-[1.65] text-[#9aa3b0]">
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
          <ul className="arch-plate grid grid-cols-1 [&>li]:border-[#e8eaee]/10 [&>li:not(:last-child)]:border-b sm:grid-cols-2 sm:[&>li:nth-child(odd)]:border-r sm:[&>li:nth-child(-n+2)]:border-b sm:[&>li:nth-last-child(-n+2)]:border-b-0">
            {PLATFORM_OUTCOMES.items.map((item, idx) => (
              <li key={item.name} className="flex min-w-0 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7fa6d6]">
                    02.{idx + 1} · {item.eyebrow}
                  </p>
                  <h3 className="mt-3 text-xl font-medium leading-snug tracking-[-0.02em] text-[#e8eaee]">
                    {item.name}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.65] text-[#9aa3b0]">{item.body}</p>
                </div>
                {item.href && item.hrefLabel ? (
                  <Link
                    href={item.href}
                    className="mt-6 inline-flex items-center text-sm font-medium text-[#e8eaee] underline decoration-[#e8eaee]/35 underline-offset-4 transition hover:text-[#9bbbe2] hover:decoration-[#9bbbe2]"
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
      className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-12 pb-16 sm:py-16 sm:pb-20`}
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
          className="inline-flex items-center font-mono text-xs uppercase tracking-[0.14em] text-[#e8eaee] underline decoration-[#e8eaee]/35 underline-offset-4 transition hover:text-[#9bbbe2] hover:decoration-[#9bbbe2]"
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
            <div className="relative w-28 shrink-0 self-stretch border-r border-[#e8eaee]/10 bg-[#16191f] sm:w-36">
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
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7a838f]">
                03.{idx + 1} · {item.eyebrow}
              </p>
              <h3 className="mt-1.5 text-base font-medium tracking-[-0.015em] text-[#e8eaee] sm:text-lg">
                {item.name}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9aa3b0]">{item.body}</p>
              {item.href && item.hrefLabel ? (
                <a
                  href={item.href}
                  {...(item.href.startsWith("http")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="mt-2.5 inline-flex items-center font-mono text-xs text-[#e8eaee] underline decoration-[#e8eaee]/35 underline-offset-4 transition hover:text-[#9bbbe2] hover:decoration-[#9bbbe2]"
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
