import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  ArchitecturalPlate,
  MarketingPageShell,
} from "@/components/marketing/MarketingChrome";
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
import { MARKETING_SHELL } from "@/lib/marketing/shell";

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
  plateNumber,
  eyebrow,
  titleId,
  title,
  imageSrc,
  imageAlt,
  imageFirst = true,
  visualHook,
  className = "",
  children,
}: {
  id: string;
  marker: string;
  plateNumber: string;
  eyebrow: string;
  titleId: string;
  title: string;
  imageSrc: string;
  imageAlt: string;
  imageFirst?: boolean;
  visualHook?: string;
  className?: string;
  children: ReactNode;
}) {
  const media = (
    <div
      className="lg:col-span-7"
      data-science-media=""
      {...(visualHook ? { [visualHook]: "" } : {})}
    >
      <ArchitecturalPlate
        plateNumber={plateNumber}
        label={eyebrow}
        src={imageSrc}
        alt={imageAlt}
        aspectClass="aspect-[16/10]"
        fit="contain"
        darkMat
        sizes="(max-width: 1024px) 100vw, 60vw"
        className="h-full"
      />
    </div>
  );
  const copy = (
    <div className="flex min-h-0 flex-col lg:col-span-5">
      <div className="arch-plate flex h-full flex-col justify-center p-6 sm:p-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">{eyebrow}</p>
        <h2
          id={titleId}
          className="mt-3 text-2xl font-medium tracking-[-0.025em] text-[#111317] sm:text-3xl"
        >
          {title}
        </h2>
        <div className="mt-4 space-y-3.5 text-[15px] leading-[1.68] text-[#4a4e57]">{children}</div>
      </div>
    </div>
  );
  return (
    <section
      id={id}
      data-science-plate={marker}
      className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 sm:py-14 ${className}`.trim()}
      aria-labelledby={titleId}
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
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
    </section>
  );
}

export default function SciencePage() {
  return (
    <div data-science-hub>
      <MarketingPageShell>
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
          plate={{
            plateNumber: "PLATE VI",
            label: "ORBITAL ARCHIVE · GRECO-FUTURISM",
            src: "/aesthetics/Greco-futurism/HHnTrf2acAA1Juo.jpeg",
            alt: "Classical domed academy under an orbital ring sky",
          }}
          actions={
            <TrackedCtaLink
              href={SCIENCE_HUB_COPY.workspaceHref}
              label={SCIENCE_HUB_COPY.workspaceCta}
              location="science_hub_hero"
              page={SCIENCE_HUB_PATH}
              className={MARKETING_HERO_PRIMARY_CTA_CLASS}
            >
              {SCIENCE_HUB_COPY.workspaceCta}
              <ArrowRight size={15} />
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
          plateNumber="FIG. 01"
          eyebrow={`01 · ${SCIENCE_FEP_COPY.eyebrow}`}
          titleId="science-fep-heading"
          title={SCIENCE_FEP_COPY.title}
          imageSrc={SCIENCE_HUB_COPY.fepImageSrc}
          imageAlt={SCIENCE_HUB_COPY.fepImageAlt}
          imageFirst={false}
        >
          <div data-science-free-energy="" id="science-epistemic-foraging" className="space-y-3.5">
            <p>{SCIENCE_FEP_COPY.influence}</p>
            <p>{SCIENCE_FEP_COPY.exploration}</p>
            <p className="font-medium text-[#111317]">{SCIENCE_FEP_COPY.name}</p>
            <p className="text-sm text-[#6c717c]">{SCIENCE_FEP_COPY.caveat}</p>
          </div>
        </SciencePlate>

        <section
          id="science-unsys-model"
          data-science-unsys-model
          className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 sm:py-14`}
          aria-labelledby="science-unsys-heading"
        >
          <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-7">
              <ArchitecturalPlate
                plateNumber="FIG. 02"
                label={`02 · ${SCIENCE_HUB_COPY.unsysEyebrow}`}
                src={SCIENCE_HUB_COPY.unsysImageSrc}
                alt={SCIENCE_HUB_COPY.unsysImageAlt}
                aspectClass="aspect-[16/10]"
                fit="contain"
                darkMat
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="h-full"
              />
            </div>
            <div className="flex min-h-0 flex-col lg:col-span-5">
              <div className="arch-plate flex h-full flex-col justify-center p-6 sm:p-8">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                  02 · {SCIENCE_HUB_COPY.unsysEyebrow}
                </p>
                <h2
                  id="science-unsys-heading"
                  className="mt-3 text-2xl font-medium tracking-[-0.025em] text-[#111317] sm:text-3xl"
                >
                  {SCIENCE_HUB_COPY.unsysTitle}
                </h2>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                  {SCIENCE_HUB_COPY.unsysKicker}
                </p>
                <p className="mt-4 text-[15px] leading-[1.68] text-[#4a4e57]">
                  {SCIENCE_HUB_COPY.unsysP1}
                </p>
                <p className="mt-3 text-[15px] leading-[1.68] text-[#4a4e57]">
                  {SCIENCE_HUB_COPY.unsysP2}
                </p>
                <p className="mt-4 border-l-2 border-[#1b4fd8] pl-3.5 text-sm font-medium leading-relaxed text-[#111317]">
                  {SCIENCE_HUB_COPY.unsysCallout}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#6c717c]">
                  {SCIENCE_HUB_COPY.unsysP3}
                </p>
                <Link
                  href={SCIENCE_LEARNING_MODEL_PATH}
                  data-science-learning-model-link
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#111317] underline decoration-[#111317]/30 underline-offset-4 transition hover:text-[#1b4fd8] hover:decoration-[#1b4fd8]"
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
          plateNumber="FIG. 03"
          eyebrow={`03 · ${SCIENCE_HUB_COPY.embeddingEyebrow}`}
          titleId="science-embedding-heading"
          title={SCIENCE_HUB_COPY.embeddingTitle}
          imageSrc={SCIENCE_HUB_COPY.embeddingImageSrc}
          imageAlt={SCIENCE_HUB_COPY.embeddingImageAlt}
          className="pb-16 sm:pb-20"
        >
          <div data-science-embedding="" className="space-y-3.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
              {SCIENCE_HUB_COPY.embeddingKicker}
            </p>
            <p>{SCIENCE_HUB_COPY.embeddingP1}</p>
            <p>{SCIENCE_HUB_COPY.embeddingP2}</p>
            <p className="border-l-2 border-[#1b4fd8] pl-3.5 font-medium text-[#111317]">
              {SCIENCE_HUB_COPY.embeddingCallout}
            </p>
          </div>
        </SciencePlate>
      </MarketingPageShell>
    </div>
  );
}
