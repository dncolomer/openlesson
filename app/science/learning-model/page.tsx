import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import { LearningModelFactorCopy } from "@/components/science/LearningModelFactorCopy";
import { LearningModelObjectGlyph } from "@/components/science/LearningModelMarks";
import { LearningModelPipelines } from "@/components/science/LearningModelPipelines";
import { LearningModelScene } from "@/components/science/LearningModelScene";
import { PublicConsoleWash, PublicPageField } from "@/components/ui/console-frame";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { LEARNING_MODEL_OBJECTS, LEARNING_MODEL_PUBLIC_LABEL } from "@/lib/learning-model";
import { standardShareSocialMetadata } from "@/lib/og/standard";
import {
  SCIENCE_LEARNING_MODEL_COPY,
  SCIENCE_LEARNING_MODEL_CONCEPT_BLURBS,
  SCIENCE_LEARNING_MODEL_PATH,
} from "@/lib/science/learning-model-copy";

const standardSocial = standardShareSocialMetadata({
  url: `https://uncertain.systems${SCIENCE_LEARNING_MODEL_PATH}`,
});

export const metadata: Metadata = {
  title: LEARNING_MODEL_PUBLIC_LABEL,
  description: SCIENCE_LEARNING_MODEL_COPY.lead,
  alternates: { canonical: `https://uncertain.systems${SCIENCE_LEARNING_MODEL_PATH}` },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

export default function ScienceLearningModelPage() {
  const copy = SCIENCE_LEARNING_MODEL_COPY;
  return (
    <main
      className="relative min-h-screen bg-[#111110] text-[#e8e4dc] selection:bg-[#d2a464]/30 selection:text-[#f2efe9]"
      data-science-learning-model
    >
      <PublicPageField />
      <PublicConsoleWash />
      <LandingNav />
      <div className={`${MARKETING_SHELL} pt-10 pb-20 sm:pt-14 sm:pb-28`}>
        <Link
          href="/science"
          className="inline-flex items-center gap-1.5 text-sm text-[#8d877d] transition hover:text-[#f2efe9]"
        >
          <ArrowLeft size={14} />
          Science
        </Link>

        <section className="mt-6 grid items-stretch gap-6 lg:grid-cols-12">
          <header className="nocturne-surface flex h-full flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <p className="nocturne-kicker">{copy.eyebrow}</p>
            <h1 className="mt-3.5 text-3xl font-normal leading-[1.1] tracking-[-0.03em] text-[#f2efe9] sm:text-4xl lg:text-[2.75rem]">
              {copy.title}
            </h1>
            <p className="mt-5 text-base leading-[1.7] text-[#a8a298] sm:text-[1.0625rem]">
              {copy.lead}
            </p>
          </header>
          <ol className="nocturne-surface h-full overflow-hidden lg:col-span-5">
            <li className="p-7 sm:p-9">
              <h2
                id="learning-model-foundation"
                className="text-lg font-medium tracking-[-0.015em] text-[#f2efe9] sm:text-xl"
              >
                {copy.foundationTitle}
              </h2>
              <p className="mt-3 text-sm leading-[1.7] text-[#a8a298]">{copy.foundation}</p>
            </li>
            <li className="border-t border-[#f2efe9]/[0.08] p-7 sm:p-9">
              <h2
                id="learning-model-how"
                className="text-lg font-medium tracking-[-0.015em] text-[#f2efe9] sm:text-xl"
              >
                {copy.howTitle}
              </h2>
              <p className="mt-3 text-sm leading-[1.7] text-[#a8a298]">{copy.how}</p>
            </li>
          </ol>
        </section>

        <section className="mt-8" aria-labelledby="learning-model-explorer-heading">
          <div className="nocturne-artifact">
            <div className="grid lg:grid-cols-12">
              <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-4">
                <h2
                  id="learning-model-explorer-heading"
                  className="text-2xl font-normal tracking-[-0.02em] text-[#f2efe9]"
                >
                  {copy.explorerTitle}
                </h2>
                <p className="mt-4 text-sm leading-[1.7] text-[#a8a298] sm:text-base">
                  <LearningModelFactorCopy text={copy.explorerLead} />
                </p>
              </div>
              <div className="min-h-[22rem] border-t border-[#f2efe9]/[0.08] lg:col-span-8 lg:border-t-0 lg:border-l">
                <div className="p-5 sm:p-6">
                  <LearningModelScene />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8" aria-labelledby="learning-model-concepts">
          <div className="nocturne-surface overflow-hidden">
            <div className="border-b border-[#f2efe9]/[0.08] px-7 py-6 sm:px-10 sm:py-7">
              <h2
                id="learning-model-concepts"
                className="text-2xl font-normal tracking-[-0.02em] text-[#f2efe9]"
              >
                {copy.conceptsTitle}
              </h2>
            </div>
            <div className="grid md:grid-cols-2">
              {LEARNING_MODEL_OBJECTS.map((concept, index) => (
                <article
                  key={concept.id}
                  data-learning-model-concept={concept.id}
                  className={`flex gap-4 p-7 sm:p-8 ${
                    index % 2 === 1 ? "md:border-l md:border-[#f2efe9]/[0.08]" : ""
                  } ${index > 1 ? "border-t border-[#f2efe9]/[0.08]" : index === 1 ? "border-t border-[#f2efe9]/[0.08] md:border-t-0" : ""}`}
                >
                  <span className="relative h-10 w-10 shrink-0 overflow-clip rounded-[2px] border border-[#d2a464]/30 text-[#d2a464] [clip-path:inset(0)]">
                    <LearningModelObjectGlyph id={concept.id} />
                  </span>
                  <div className="min-w-0">
                    <p className="nocturne-kicker-muted">{concept.symbol}</p>
                    <h3 className="mt-1 text-lg font-medium text-[#f2efe9]">{concept.name}</h3>
                    <p className="mt-2 text-sm leading-[1.7] text-[#a8a298] sm:text-[15px]">
                      {SCIENCE_LEARNING_MODEL_CONCEPT_BLURBS[concept.id] ?? concept.meaning}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-8" aria-labelledby="learning-model-modes">
          <div className="nocturne-surface overflow-hidden">
            <div className="px-7 py-7 sm:px-10 sm:py-8">
              <h2
                id="learning-model-modes"
                className="text-2xl font-normal tracking-[-0.02em] text-[#f2efe9]"
              >
                {copy.pipelinesTitle}
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
                {copy.pipelinesLead}
              </p>
            </div>
            <div className="border-t border-[#f2efe9]/[0.08]">
              <LearningModelPipelines />
            </div>
          </div>
        </section>

        <section className="mt-8" aria-labelledby="learning-model-projection">
          <article className="nocturne-surface p-7 sm:p-10 lg:p-12">
            <p className="nocturne-kicker">{copy.projectionTitle}</p>
            <h2
              id="learning-model-projection"
              className="mt-3 text-2xl font-normal tracking-[-0.02em] text-[#f2efe9]"
            >
              {copy.projectionHeading}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
              {copy.projection}
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#7a756d]">{copy.caveat}</p>
          </article>
        </section>

        <p className="mt-8">
          <Link
            href="/science#science-unsys-model"
            className="nocturne-link inline-flex items-center gap-1.5 text-sm"
          >
            Science
            <ArrowRight size={14} className="text-[#d2a464]" />
          </Link>
        </p>
      </div>
      <div className="relative z-10">
        <Footer />
      </div>
    </main>
  );
}
