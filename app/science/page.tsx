import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import { TrackedCtaLink } from "@/components/TrackedCtaLink";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MarketingDirectoryHero,
} from "@/components/marketing/MarketingDirectoryHero";
import { SCIENCE_FEP_COPY } from "@/lib/science/free-energy-principle-copy";
import { SCIENCE_LEARNING_MODEL_PATH } from "@/lib/science/learning-model-copy";
import {
  SCIENCE_HUB_COPY,
  SCIENCE_HUB_DIRECTORY,
  SCIENCE_HUB_PATH,
} from "@/lib/science/hub";
import { standardShareSocialMetadata } from "@/lib/og/standard";
import { MARKETING_MEDIA_FILL_CLASS, MARKETING_SHELL } from "@/lib/marketing/shell";

const standardSocial = standardShareSocialMetadata({
  url: `https://uncertain.systems${SCIENCE_HUB_PATH}`,
});

export const metadata: Metadata = {
  title: "Science",
  description: SCIENCE_HUB_COPY.description,
  alternates: { canonical: "https://uncertain.systems/science" },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

function SciencePlate({
  id,
  marker,
  eyebrow,
  titleId,
  title,
  imageSrc,
  imageAlt,
  imageFirst = true,
  visualHook,
  banded = false,
  children,
}: {
  id: string;
  marker: string;
  eyebrow: string;
  titleId: string;
  title: string;
  imageSrc: string;
  imageAlt: string;
  imageFirst?: boolean;
  visualHook?: string;
  banded?: boolean;
  children: ReactNode;
}) {
  const media = (
    <div
      className="lg:col-span-7"
      data-science-media=""
      {...(visualHook ? { [visualHook]: "" } : {})}
    >
      <div
        className={`relative min-h-[19rem] w-full overflow-hidden ${MARKETING_MEDIA_FILL_CLASS} p-3 sm:min-h-[24rem] sm:p-5 lg:min-h-[28rem]`}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          className="object-contain p-3 sm:p-5"
          sizes="(max-width: 1024px) 100vw, 60vw"
        />
      </div>
    </div>
  );
  const copy = (
    <div className="flex flex-col justify-center lg:col-span-5">
      <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
        {eyebrow}
      </p>
      <h2
        id={titleId}
        className="font-display mt-3 text-3xl font-normal leading-[1.1] tracking-[-0.015em] text-[#181715] sm:text-4xl"
      >
        {title}
      </h2>
      <div className="mt-5 space-y-4 text-[15px] leading-[1.75] text-[#4A4640] sm:text-[16px]">
        {children}
      </div>
    </div>
  );
  return (
    <section
      id={id}
      data-science-plate={marker}
      className={`border-t border-[#181715]/10 py-16 sm:py-24 ${banded ? "bg-[#EFEAE0]/55" : ""}`}
      aria-labelledby={titleId}
    >
      <div className={MARKETING_SHELL}>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {imageFirst ? (
            <>
              {media}
              {copy}
            </>
          ) : (
            <>
              {copy}
              {media}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function SciencePage() {
  return (
    <MarketingPageShell>
      <div data-science-hub>
        <MarketingDirectoryHero
          id="why"
          data-science-why=""
          eyebrows={[SCIENCE_HUB_COPY.eyebrowScience]}
          title={SCIENCE_HUB_COPY.title}
          directoryEyebrow={SCIENCE_HUB_COPY.directoryEyebrow}
          directoryTitle={SCIENCE_HUB_COPY.directoryTitle}
          directoryLead={SCIENCE_HUB_COPY.directoryLead}
          directoryHeadingId="science-directory-heading"
          links={SCIENCE_HUB_DIRECTORY}
          marker="science-hub"
          anchorImage="/aesthetics/Greco-futurism/HHnTrf2acAA1Juo.jpeg"
          anchorAlt="Classical marble civic halls and river valley beneath a sweeping orbital horizon"
          anchorPlate="Plate VI · Scientific Foundations"
          anchorCaption="Active inference, explicit uncertainty models, and embedding space for genuine work."
          actions={
            <TrackedCtaLink
              href={SCIENCE_HUB_COPY.workspaceHref}
              label={SCIENCE_HUB_COPY.workspaceCta}
              location="science_hub_hero"
              page={SCIENCE_HUB_PATH}
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {SCIENCE_HUB_COPY.workspaceCta}
              <ArrowRight className="ml-2" size={16} />
            </TrackedCtaLink>
          }
        >
          {SCIENCE_HUB_COPY.lead.map((paragraph) => (
            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
          ))}
        </MarketingDirectoryHero>

        <SciencePlate
          id="science-free-energy"
          marker="free-energy"
          eyebrow={`01 · ${SCIENCE_FEP_COPY.eyebrow}`}
          titleId="science-fep-heading"
          title={SCIENCE_FEP_COPY.title}
          imageSrc={SCIENCE_HUB_COPY.fepImageSrc}
          imageAlt={SCIENCE_HUB_COPY.fepImageAlt}
          imageFirst={false}
          banded
        >
          <div data-science-free-energy="" id="science-epistemic-foraging" className="space-y-4">
            <p>{SCIENCE_FEP_COPY.influence}</p>
            <p>{SCIENCE_FEP_COPY.exploration}</p>
            <p className="font-medium text-[#181715]">{SCIENCE_FEP_COPY.name}</p>
            <p className="text-sm text-[#787166]">{SCIENCE_FEP_COPY.caveat}</p>
          </div>
        </SciencePlate>

        <section
          id="science-unsys-model"
          data-science-unsys-model
          className="border-t border-[#181715]/10 py-16 sm:py-24"
          aria-labelledby="science-unsys-heading"
        >
          <div className={MARKETING_SHELL}>
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-7">
                <div
                  className={`relative min-h-[19rem] w-full overflow-hidden ${MARKETING_MEDIA_FILL_CLASS} p-3 sm:min-h-[24rem] sm:p-5 lg:min-h-[28rem]`}
                >
                  <Image
                    src={SCIENCE_HUB_COPY.unsysImageSrc}
                    alt={SCIENCE_HUB_COPY.unsysImageAlt}
                    fill
                    className="object-contain p-3 sm:p-5"
                    sizes="(max-width: 1024px) 100vw, 60vw"
                  />
                </div>
              </div>
              <div className="flex flex-col justify-center lg:col-span-5">
                <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
                  02 · {SCIENCE_HUB_COPY.unsysEyebrow}
                </p>
                <h2
                  id="science-unsys-heading"
                  className="font-display mt-3 text-3xl font-normal leading-[1.1] tracking-[-0.015em] text-[#181715] sm:text-4xl"
                >
                  {SCIENCE_HUB_COPY.unsysTitle}
                </h2>
                <p className="font-mono-editorial mt-2 text-[10px] uppercase tracking-[0.18em] text-[#787166]">
                  {SCIENCE_HUB_COPY.unsysKicker}
                </p>
                <p className="mt-5 text-[15px] leading-[1.75] text-[#4A4640] sm:text-[16px]">
                  {SCIENCE_HUB_COPY.unsysP1}
                </p>
                <p className="mt-4 text-[15px] leading-[1.75] text-[#4A4640] sm:text-[16px]">
                  {SCIENCE_HUB_COPY.unsysP2}
                </p>
                <p className="mt-5 font-medium text-[#181715]">{SCIENCE_HUB_COPY.unsysCallout}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#787166]">
                  {SCIENCE_HUB_COPY.unsysP3}
                </p>
                <Link
                  href={SCIENCE_LEARNING_MODEL_PATH}
                  data-science-learning-model-link
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32]"
                >
                  {SCIENCE_HUB_COPY.unsysExplore}
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <SciencePlate
          id="science-embedding"
          marker="embedding"
          eyebrow={`03 · ${SCIENCE_HUB_COPY.embeddingEyebrow}`}
          titleId="science-embedding-heading"
          title={SCIENCE_HUB_COPY.embeddingTitle}
          imageSrc={SCIENCE_HUB_COPY.embeddingImageSrc}
          imageAlt={SCIENCE_HUB_COPY.embeddingImageAlt}
          banded
        >
          <div data-science-embedding="" className="space-y-4">
            <p className="font-mono-editorial text-[10px] uppercase tracking-[0.18em] text-[#787166]">
              {SCIENCE_HUB_COPY.embeddingKicker}
            </p>
            <p>{SCIENCE_HUB_COPY.embeddingP1}</p>
            <p>{SCIENCE_HUB_COPY.embeddingP2}</p>
            <p className="font-medium text-[#181715]">{SCIENCE_HUB_COPY.embeddingCallout}</p>
          </div>
        </SciencePlate>
      </div>
    </MarketingPageShell>
  );
}
