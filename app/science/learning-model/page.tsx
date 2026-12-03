import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import { LearningModelFactorCopy } from "@/components/science/LearningModelFactorCopy";
import { LearningModelObjectGlyph } from "@/components/science/LearningModelMarks";
import { LearningModelPipelines } from "@/components/science/LearningModelPipelines";
import { LearningModelScene } from "@/components/science/LearningModelScene";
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
    <div data-science-learning-model>
      <MarketingPageShell>
        <div className={`${MARKETING_SHELL} pt-6 pb-16 sm:pt-8 sm:pb-20`}>
          <Link
            href="/science"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#6c717c] transition hover:text-[#1b4fd8]"
          >
            <ArrowLeft size={14} />
            Science
          </Link>

          <section className="mt-5 grid items-stretch gap-6 lg:grid-cols-12">
            <header className="arch-plate flex h-full flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                00 · {copy.eyebrow}
              </p>
              <h1 className="mt-3 text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-[#111317] sm:text-4xl lg:text-[2.75rem]">
                {copy.title}
              </h1>
              <p className="mt-5 text-[15px] leading-[1.68] text-[#4a4e57] sm:text-base">
                {copy.lead}
              </p>
            </header>
            <ol className="arch-plate h-full divide-y divide-[#111317]/14 overflow-hidden lg:col-span-5">
              <li className="p-6 sm:p-7">
                <h2
                  id="learning-model-foundation"
                  className="text-lg font-medium tracking-[-0.02em] text-[#111317] sm:text-xl"
                >
                  {copy.foundationTitle}
                </h2>
                <p className="mt-2.5 text-sm leading-[1.65] text-[#4a4e57]">{copy.foundation}</p>
              </li>
              <li className="p-6 sm:p-7">
                <h2
                  id="learning-model-how"
                  className="text-lg font-medium tracking-[-0.02em] text-[#111317] sm:text-xl"
                >
                  {copy.howTitle}
                </h2>
                <p className="mt-2.5 text-sm leading-[1.65] text-[#4a4e57]">{copy.how}</p>
              </li>
            </ol>
          </section>

          <section className="mt-6" aria-labelledby="learning-model-explorer-heading">
            <div className="arch-plate overflow-hidden">
              <div className="grid lg:grid-cols-12">
                <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                    01 · INTERACTIVE EXPLORER
                  </p>
                  <h2
                    id="learning-model-explorer-heading"
                    className="mt-2 text-2xl font-medium tracking-[-0.02em] text-[#111317]"
                  >
                    {copy.explorerTitle}
                  </h2>
                  <p className="mt-4 text-sm leading-[1.68] text-[#4a4e57] sm:text-[15px]">
                    <LearningModelFactorCopy text={copy.explorerLead} />
                  </p>
                </div>
                <div className="console-copy min-h-[22rem] border-t border-[#111317]/14 bg-[#07111f] text-zinc-200 lg:col-span-8 lg:border-t-0 lg:border-l">
                  <div className="p-4 sm:p-5">
                    <LearningModelScene />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-6" aria-labelledby="learning-model-concepts">
            <div className="arch-plate overflow-hidden">
              <div className="border-b border-[#111317]/14 bg-[#f5f3ee]/70 px-6 py-5 sm:px-8">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                  02 · VOCABULARY
                </p>
                <h2
                  id="learning-model-concepts"
                  className="mt-1.5 text-2xl font-medium tracking-[-0.02em] text-[#111317]"
                >
                  {copy.conceptsTitle}
                </h2>
              </div>
              <div className="grid md:grid-cols-2">
                {LEARNING_MODEL_OBJECTS.map((concept, index) => (
                  <article
                    key={concept.id}
                    data-learning-model-concept={concept.id}
                    className={`flex gap-4 p-6 sm:p-7 ${
                      index % 2 === 1 ? "md:border-l md:border-[#111317]/14" : ""
                    } ${
                      index > 1
                        ? "border-t border-[#111317]/14"
                        : index === 1
                          ? "border-t border-[#111317]/14 md:border-t-0"
                          : ""
                    }`}
                  >
                    <span className="relative h-10 w-10 shrink-0 overflow-clip border border-[#111317]/20 bg-[#f5f3ee] text-[#111317] [clip-path:inset(0)]">
                      <LearningModelObjectGlyph id={concept.id} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1b4fd8]">
                        {concept.symbol}
                      </p>
                      <h3 className="mt-1 text-lg font-medium text-[#111317]">{concept.name}</h3>
                      <p className="mt-2 text-sm leading-[1.65] text-[#4a4e57] sm:text-[15px]">
                        {SCIENCE_LEARNING_MODEL_CONCEPT_BLURBS[concept.id] ?? concept.meaning}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-6" aria-labelledby="learning-model-modes">
            <div className="arch-plate overflow-hidden">
              <div className="px-6 py-6 sm:px-8">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                  03 · MODES
                </p>
                <h2
                  id="learning-model-modes"
                  className="mt-1.5 text-2xl font-medium tracking-[-0.02em] text-[#111317]"
                >
                  {copy.pipelinesTitle}
                </h2>
                <p className="mt-3 text-[15px] leading-[1.68] text-[#4a4e57]">
                  {copy.pipelinesLead}
                </p>
              </div>
              <div className="border-t border-[#111317]/14 bg-[#07111f] text-zinc-200">
                <LearningModelPipelines />
              </div>
            </div>
          </section>

          <section className="mt-6" aria-labelledby="learning-model-projection">
            <article className="arch-plate p-6 sm:p-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                04 · {copy.projectionTitle}
              </p>
              <h2
                id="learning-model-projection"
                className="mt-2 text-2xl font-medium tracking-[-0.02em] text-[#111317]"
              >
                {copy.projectionHeading}
              </h2>
              <p className="mt-4 text-[15px] leading-[1.68] text-[#4a4e57] sm:text-base">
                {copy.projection}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#6c717c]">{copy.caveat}</p>
            </article>
          </section>

          <p className="mt-8">
            <Link
              href="/science#science-unsys-model"
              className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#111317] underline decoration-[#111317]/30 underline-offset-4 transition hover:text-[#1b4fd8] hover:decoration-[#1b4fd8]"
            >
              Back to Science
              <ArrowRight size={14} />
            </Link>
          </p>
        </div>
      </MarketingPageShell>
    </div>
  );
}
