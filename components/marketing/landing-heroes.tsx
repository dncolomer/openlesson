"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/marketing/MarketingChrome";
import { TrackedCtaLink } from "@/components/TrackedCtaLink";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MARKETING_HERO_SECONDARY_CTA_CLASS,
} from "@/components/marketing/MarketingDirectoryHero";
import {
  PublicConsoleWash,
  PublicPageField,
  PUBLIC_FIELD_STILLS,
} from "@/components/ui/console-frame";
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

/** Deep warm charcoal ground behind the hero3 artifact still. */
export const LANDING_FIELD_BG_CLASS = "bg-[#0f1012]";

export function LandingWash() {
  const [bgImage, setBgImage] = useState("");

  useEffect(() => {
    setBgImage(PUBLIC_FIELD_STILLS[Math.floor(Math.random() * PUBLIC_FIELD_STILLS.length)]);
  }, []);

  return (
    <>
      <PublicPageField image={bgImage} />
      <PublicConsoleWash />
    </>
  );
}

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
      className="nocturne-link mt-4 inline-flex items-center text-sm font-medium"
    >
      {label}
      <ArrowRight className="ml-2 text-[#d2a464]" size={14} />
    </TrackedCtaLink>
  );
}

/** Combined hero: stacked still + copy on mobile, overlaid from md up. */
export function LandingHeroEditorial({
  location = "landing_layers",
}: {
  location?: string;
}) {
  const copy = LANDING_HERO_COPY;
  return (
    <section className={`${MARKETING_SHELL} pt-8 pb-0 sm:pt-12`} data-home-hero data-home-hero-editorial>
      <div className="nocturne-artifact" data-home-layers>
        <div
          className={`relative w-full md:aspect-video md:max-h-[calc(100svh-7.5rem)] ${LANDING_FIELD_BG_CLASS}`}
        >
          <div className="relative aspect-video w-full md:absolute md:inset-0 md:aspect-auto">
            <Image
              src={LANDING_HERO_STILL}
              alt={LANDING_HERO_STILL_ALT}
              fill
              unoptimized
              className="object-cover object-center"
              sizes="100vw"
              priority
            />
            <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-[#111110] via-[#111110]/72 via-[40%] to-[#111110]/10 md:block" />
          </div>
          <div className="relative z-10 border-t border-[#f2efe9]/[0.08] bg-[#161513]/92 px-6 py-7 text-left sm:px-9 sm:py-8 md:absolute md:inset-0 md:flex md:h-full md:flex-col md:items-start md:justify-end md:border-t-0 md:bg-transparent md:px-10 md:pb-10 md:pt-16 xl:px-12 xl:pb-12">
            <p className="nocturne-kicker">{copy.eyebrow}</p>
            <h1 className="mt-3 max-w-3xl text-[2rem] font-normal leading-[1.06] tracking-[-0.03em] text-[#f2efe9] sm:text-5xl lg:text-[3.5rem]">
              {copy.h1}
            </h1>
            <div className="mt-4 max-w-2xl space-y-3.5 text-[15px] leading-[1.7] text-[#a8a298] sm:mt-5 sm:text-base md:text-[#d8d3ca]">
              <p>{copy.p1}</p>
              <p>{copy.p2}</p>
            </div>
          </div>
        </div>
        <ol className="grid border-t border-[#f2efe9]/[0.08] bg-[#171614]/90 md:grid-cols-1">
          {LANDING_USES.map((product, index) => (
            <li
              key={product.href}
              className={`flex flex-col px-6 py-7 sm:px-9 sm:py-8 xl:px-12 ${
                index > 0 ? "border-t border-[#f2efe9]/[0.08] md:border-t-0 md:border-l" : ""
              }`}
            >
              <p className="nocturne-kicker-muted">
                {String(index + 1).padStart(2, "0")} · {product.eyebrow}
              </p>
              <h2 className="mt-2 text-xl font-medium tracking-[-0.015em] text-[#f2efe9] sm:text-2xl">
                {product.name}
              </h2>
              <p className="mt-2 max-w-3xl text-[15px] leading-[1.7] text-[#a8a298] sm:text-base">
                {product.dek}
              </p>
              <UseLink href={product.href} label={product.cta} location={location} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function LandingCoreSection() {
  return (
    <section className={`${MARKETING_SHELL} pt-14 sm:pt-20`} data-home-core>
      <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="h-full lg:col-span-5" data-home-core-visual>
          <div className="nocturne-artifact flex h-full min-h-[16rem] flex-col">
            <div className="relative min-h-[16rem] flex-1">
              <Image
                src={PLATFORM_CORE.imageSrc}
                alt={PLATFORM_CORE.imageAlt}
                fill
                className={`object-contain p-3 ${MARKETING_MEDIA_FILL_CLASS}`}
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
            <div className="border-t border-[#f2efe9]/[0.08] bg-[#141311]/90 px-5 py-3">
              <p className="text-xs tracking-[0.08em] text-[#8d877d]">
                {PLATFORM_CORE.visualCaption}
              </p>
            </div>
          </div>
        </div>
        <div className="nocturne-surface flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
          <p className="nocturne-kicker">{PLATFORM_CORE.eyebrow}</p>
          <h2 className="mt-3 max-w-xl text-2xl font-normal leading-[1.15] tracking-[-0.025em] text-[#f2efe9] sm:text-3xl lg:text-[2.15rem]">
            {PLATFORM_CORE.title}
          </h2>
          <p className="mt-5 text-[15px] leading-[1.75] text-[#a8a298] sm:text-base">{PLATFORM_CORE.p1}</p>
          <p className="mt-4 text-[15px] leading-[1.75] text-[#a8a298] sm:text-base">{PLATFORM_CORE.p2}</p>
          <Link
            href={PLATFORM_CORE.scienceHref}
            className="nocturne-link mt-6 inline-flex items-center text-sm font-medium"
          >
            {PLATFORM_CORE.scienceLabel}
            <ArrowRight className="ml-2 text-[#d2a464]" size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function LandingProofSection() {
  return (
    <section className={`${MARKETING_SHELL} pb-20 pt-16 sm:pb-28 sm:pt-24`} data-home-proof>
      <SectionHeading eyebrow={PLATFORM_PROOF.eyebrow} title={PLATFORM_PROOF.title} mark={false} />
      <ul className="mt-8 flex flex-col gap-5 xl:grid xl:grid-cols-2">
        {PLATFORM_PROOF.items.map((item) => (
          <li
            key={item.name}
            className="nocturne-surface nocturne-surface-hover group flex min-h-[7.25rem] min-w-0 flex-row overflow-hidden"
          >
            <div className="relative w-28 shrink-0 self-stretch border-r border-[#f2efe9]/[0.07] bg-[#141311]/90 sm:w-36 lg:w-40">
              <div className="absolute inset-4 sm:inset-5">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  className="object-contain opacity-75 brightness-0 invert transition duration-300 group-hover:opacity-95"
                  sizes="160px"
                />
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-4 sm:px-6 sm:py-5">
              <p className="nocturne-kicker-muted">{item.eyebrow}</p>
              <h4 className="mt-1.5 text-base font-medium tracking-[-0.01em] text-[#f2efe9] sm:text-lg">
                {item.name}
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[#a8a298]">{item.body}</p>
              {item.href && item.hrefLabel ? (
                <a
                  href={item.href}
                  {...(item.href.startsWith("http")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="nocturne-link mt-2.5 inline-flex items-center text-sm font-medium"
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

export function LandingOutcomesSection() {
  return (
    <section className={`${MARKETING_SHELL} pt-16 sm:pt-24`} data-home-outcomes>
      <SectionHeading eyebrow={PLATFORM_OUTCOMES.eyebrow} title={PLATFORM_OUTCOMES.title} mark={false} />
      <p className="mt-5 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
        {PLATFORM_OUTCOMES.lead}
      </p>
      <ul className="mt-8 flex flex-col gap-5 xl:grid xl:grid-cols-3">
        {PLATFORM_OUTCOMES.items.map((item) => (
          <li
            key={item.name}
            className="nocturne-surface nocturne-surface-hover flex min-h-[11rem] min-w-0 flex-col justify-between p-7 sm:p-8"
          >
            <div>
              <p className="nocturne-kicker">{item.eyebrow}</p>
              <h4 className="mt-2.5 text-lg font-medium tracking-[-0.015em] text-[#f2efe9] sm:text-xl">
                {item.name}
              </h4>
              <p className="mt-3 text-sm leading-[1.7] text-[#a8a298] sm:text-[15px]">{item.body}</p>
            </div>
            {item.href && item.hrefLabel ? (
              <Link
                href={item.href}
                className="nocturne-link mt-5 inline-flex items-center text-sm font-medium"
              >
                {item.hrefLabel}
                <ArrowRight className="ml-2 text-[#d2a464]" size={14} />
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center" data-home-cta>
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
    </section>
  );
}
