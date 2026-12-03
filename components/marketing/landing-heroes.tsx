"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ClassicalAnchorPlate, SectionHeading } from "@/components/marketing/MarketingChrome";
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
import { MARKETING_MEDIA_FILL_CLASS, MARKETING_SHELL } from "@/lib/marketing/shell";
import {
  PLATFORM_CORE,
  PLATFORM_OUTCOMES,
  PLATFORM_PROOF,
} from "@/lib/marketing/platform";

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
      className="mt-4 inline-flex items-center text-sm font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
    >
      {label}
      <ArrowRight className="ml-2" size={14} />
    </TrackedCtaLink>
  );
}

/** Calm Classical hero: editorial serif opening + matted live Work canvas plate + Greco-futurist anchor. */
export function LandingHeroEditorial({
  location = "landing_layers",
}: {
  location?: string;
}) {
  const copy = LANDING_HERO_COPY;
  return (
    <section
      className={`${MARKETING_SHELL} pb-16 pt-12 sm:pb-24 sm:pt-16 lg:pb-28 lg:pt-20`}
      data-home-hero
      data-home-hero-editorial
    >
      <div data-home-layers>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
              Uncertain Systems · {copy.eyebrow}
            </p>
            <h1 className="font-display mt-4 max-w-4xl text-4xl font-normal leading-[1.04] tracking-[-0.02em] text-[#181715] sm:text-6xl lg:text-[4.5rem]">
              {copy.h1}
            </h1>
          </div>
          <div className="lg:col-span-4 lg:pb-2">
            <ol className="grid border-t border-[#181715]/15 pt-5 md:grid-cols-1">
              {LANDING_USES.map((product, index) => (
                <li key={product.href} className="flex flex-col">
                  <p className="font-mono-editorial text-[10px] uppercase tracking-[0.22em] text-[#787166]">
                    {String(index + 1).padStart(2, "0")} · {product.eyebrow}
                  </p>
                  <h2 className="font-display mt-1.5 text-2xl font-normal text-[#181715]">
                    {product.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A4640]">{product.dek}</p>
                  <UseLink href={product.href} label={product.cta} location={location} />
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-10 grid max-w-4xl gap-5 border-t border-[#181715]/10 pt-8 text-[16px] leading-[1.7] text-[#4A4640] sm:grid-cols-2 sm:gap-10 sm:text-[17px]">
          <p>{copy.p1}</p>
          <p>{copy.p2}</p>
        </div>

        <figure className="mt-12 sm:mt-16">
          <div className={`relative aspect-video w-full overflow-hidden ${MARKETING_MEDIA_FILL_CLASS} p-3 sm:p-5 lg:p-8`}>
            <div className="relative h-full w-full overflow-hidden">
              <Image
                src={LANDING_HERO_STILL}
                alt={LANDING_HERO_STILL_ALT}
                fill
                unoptimized
                className="object-cover object-center"
                sizes="(max-width: 1280px) 100vw, 82rem"
                priority
              />
            </div>
          </div>
          <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-[#181715]/10 pt-2.5">
            <span className="font-mono-editorial text-[10px] uppercase tracking-[0.22em] text-[#8C4F32]">
              Figure I · Live Protocol Canvas
            </span>
            <span className="text-xs text-[#787166]">
              Spoken questions, canvas revisions, and verification checks captured as a work trace.
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

export function LandingCoreSection() {
  return (
    <section
      className="border-y border-[#181715]/10 bg-[#EFEAE0]/55 py-16 sm:py-24 lg:py-28"
      data-home-core
    >
      <div className={MARKETING_SHELL}>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6" data-home-core-visual>
            <figure>
              <div className={`relative aspect-[4/3] w-full overflow-hidden ${MARKETING_MEDIA_FILL_CLASS} p-4 sm:p-6`}>
                <Image
                  src={PLATFORM_CORE.imageSrc}
                  alt={PLATFORM_CORE.imageAlt}
                  fill
                  className="object-contain p-3 sm:p-5"
                  sizes="(max-width: 1024px) 100vw, 48vw"
                />
              </div>
              <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-[#181715]/12 pt-2.5">
                <span className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                  Figure II
                </span>
                <span className="font-mono-editorial text-[10px] uppercase tracking-[0.16em] text-[#787166]">
                  {PLATFORM_CORE.visualCaption}
                </span>
              </figcaption>
            </figure>
          </div>

          <div className="lg:col-span-6">
            <SectionHeading eyebrow={PLATFORM_CORE.eyebrow} title={PLATFORM_CORE.title} mark={false} />
            <div className="mt-6 space-y-4 text-[16px] leading-[1.7] text-[#4A4640]">
              <p>{PLATFORM_CORE.p1}</p>
              <p>{PLATFORM_CORE.p2}</p>
            </div>
            <Link
              href={PLATFORM_CORE.scienceHref}
              className="mt-8 inline-flex items-center text-sm font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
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
      className={`${MARKETING_SHELL} py-16 sm:py-24 lg:py-28`}
      data-home-outcomes
    >
      <div className="max-w-3xl">
        <SectionHeading eyebrow={PLATFORM_OUTCOMES.eyebrow} title={PLATFORM_OUTCOMES.title} mark={false} />
        <p className="mt-5 text-[16px] leading-[1.7] text-[#4A4640] sm:text-[17px]">
          {PLATFORM_OUTCOMES.lead}
        </p>
      </div>

      <ul className="mt-14 grid gap-10 border-t border-[#181715]/12 pt-10 xl:grid-cols-3 xl:gap-12">
        {PLATFORM_OUTCOMES.items.map((item, index) => (
          <li key={item.name} className="flex flex-col">
            <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
              {String(index + 1).padStart(2, "0")} · {item.eyebrow}
            </p>
            <h3 className="font-display mt-3 text-2xl font-normal leading-[1.15] text-[#181715] sm:text-[1.75rem]">
              {item.name}
            </h3>
            <p className="mt-3 flex-1 text-[15px] leading-[1.7] text-[#4A4640]">{item.body}</p>
            {item.href && item.hrefLabel ? (
              <Link
                href={item.href}
                className="mt-5 inline-flex items-center text-sm font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
              >
                {item.hrefLabel}
                <ArrowRight className="ml-2" size={14} />
              </Link>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-center" data-home-cta>
        <TrackedCtaLink
          href={PLATFORM_OUTCOMES.ctaHref}
          label={PLATFORM_OUTCOMES.cta}
          location="landing_outcomes"
          page="/"
          className={MARKETING_HERO_PRIMARY_CTA_CLASS}
        >
          {PLATFORM_OUTCOMES.cta}
          <ArrowRight className="ml-2" size={16} />
        </TrackedCtaLink>
        <Link href={PLATFORM_OUTCOMES.moreHref} className={MARKETING_HERO_SECONDARY_CTA_CLASS}>
          {PLATFORM_OUTCOMES.moreCta}
        </Link>
      </div>

      <div className="mt-16 sm:mt-24">
        <ClassicalAnchorPlate
          src="/aesthetics/Greco-futurism/HH_tnSba0AAGxOF.jpeg"
          alt="Classical travertine courtyard with bronze architectural inlay and cypress trees against sunlit cliffs"
          plateNumber="Plate I · Research Architecture"
          caption="European open infrastructure for process-based understanding."
        />
      </div>
    </section>
  );
}

export function LandingProofSection() {
  return (
    <section
      className="border-t border-[#181715]/10 bg-[#FAF8F4] py-16 sm:py-24 lg:py-28"
      data-home-proof
    >
      <div className={MARKETING_SHELL}>
        <SectionHeading eyebrow={PLATFORM_PROOF.eyebrow} title={PLATFORM_PROOF.title} mark={false} />
        <ul className="mt-12 grid gap-x-14 border-t border-[#181715]/12 xl:grid-cols-2">
          {PLATFORM_PROOF.items.map((item) => (
            <li
              key={item.name}
              className="flex items-start gap-6 border-b border-[#181715]/12 py-7"
            >
              <div className="relative flex h-16 w-24 shrink-0 items-center justify-center bg-[#EFEAE0] p-3 sm:w-28">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  className="object-contain p-3 brightness-0 opacity-80"
                  sizes="112px"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#787166]">
                  {item.eyebrow}
                </p>
                <h4 className="font-display mt-1 text-xl font-normal leading-snug text-[#181715] sm:text-2xl">
                  {item.name}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A4640]">{item.body}</p>
                {item.href && item.hrefLabel ? (
                  <a
                    href={item.href}
                    {...(item.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="mt-2.5 inline-flex items-center text-xs font-medium text-[#181715] underline decoration-[#8C4F32]/45 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
                  >
                    {item.hrefLabel}
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
