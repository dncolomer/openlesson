import Link from "next/link";
import { ClassicalAnchorPlate, MarketingPageShell } from "@/components/marketing/MarketingChrome";
import { UNIFIED_PRICING_COPY } from "@/lib/pricing/unified-copy";
import { MARKETING_SHELL } from "@/lib/marketing/shell";

export default function PricingPage() {
  return (
    <MarketingPageShell>
      <section className={`${MARKETING_SHELL} pb-16 pt-12 sm:pb-24 sm:pt-16 lg:pb-28 lg:pt-20`}>
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start lg:gap-16">
          <div className="lg:col-span-4">
            <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
              {UNIFIED_PRICING_COPY.eyebrow}
            </p>
            <h1 className="font-display mt-4 text-4xl font-normal leading-[1.06] tracking-[-0.02em] text-[#181715] sm:text-5xl lg:text-[3.5rem]">
              {UNIFIED_PRICING_COPY.title}
            </h1>
            <p className="mt-6 text-[16px] leading-[1.7] text-[#4A4640]">
              {UNIFIED_PRICING_COPY.lead}
            </p>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm">
              <a
                href={UNIFIED_PRICING_COPY.githubHref}
                data-testid="pricing-github-link"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
              >
                {UNIFIED_PRICING_COPY.githubCta}
              </a>
              <Link
                href={UNIFIED_PRICING_COPY.embeddingsHref}
                data-testid="pricing-embeddings-link"
                className="inline-flex items-center font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
              >
                {UNIFIED_PRICING_COPY.embeddingsCta}
              </Link>
              <a
                href={UNIFIED_PRICING_COPY.academyHref}
                data-testid="pricing-academy-k-link"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
              >
                {UNIFIED_PRICING_COPY.academyCta}
              </a>
            </div>
            <p className="mt-8 border-t border-[#181715]/12 pt-5 text-sm text-[#787166]">
              {UNIFIED_PRICING_COPY.note}
            </p>
          </div>

          <div data-testid="pricing-layout" className="w-full lg:col-span-8">
            <div
              data-testid="pricing-plans"
              className="divide-y divide-[#181715]/12 border-y border-[#181715]/15"
            >
              {UNIFIED_PRICING_COPY.offers.map((offer, index) => {
                const external = offer.href.startsWith("http");
                return (
                  <div
                    key={offer.id}
                    id={offer.id}
                    data-testid={`pricing-sku-${offer.id}`}
                    className="flex flex-col gap-5 py-8 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 max-w-xl">
                      <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#787166]">
                        {String(index + 1).padStart(2, "0")} · {offer.cadence}
                      </p>
                      <h2 className="font-display mt-1.5 text-2xl font-normal text-[#181715] sm:text-[1.75rem]">
                        {offer.name}
                      </h2>
                      <p className="mt-1.5 text-sm font-medium text-[#8C4F32]">
                        {offer.priceLabel}
                      </p>
                      <p className="mt-3 text-[15px] leading-[1.7] text-[#4A4640]">{offer.body}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-4 sm:pt-6">
                      {offer.secondaryHref && offer.secondaryCta ? (
                        <Link
                          href={offer.secondaryHref}
                          className="text-sm font-medium text-[#4A4640] underline decoration-[#181715]/25 underline-offset-4 transition hover:text-[#8C4F32]"
                        >
                          {offer.secondaryCta}
                        </Link>
                      ) : null}
                      <a
                        href={offer.href}
                        data-testid={`pricing-cta-${offer.id}`}
                        {...(external
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        className="border border-[#181715]/25 bg-transparent px-5 py-2.5 text-sm font-medium text-[#181715] transition hover:border-[#181715] hover:bg-[#181715] hover:text-[#F7F4EE]"
                      >
                        {offer.cta}
                      </a>
                    </div>
                  </div>
                );
              })}

              <div id="mapping">
                <div
                  id="custom"
                  data-testid="pricing-sku-custom"
                  className="flex flex-col gap-5 py-8 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 max-w-xl">
                    <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#787166]">
                      05 · {UNIFIED_PRICING_COPY.custom.cadence}
                    </p>
                    <h2 className="font-display mt-1.5 text-2xl font-normal text-[#181715] sm:text-[1.75rem]">
                      {UNIFIED_PRICING_COPY.custom.name}
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-[#8C4F32]">
                      {UNIFIED_PRICING_COPY.custom.priceLabel}
                    </p>
                    <p className="mt-3 text-[15px] leading-[1.7] text-[#4A4640]">
                      {UNIFIED_PRICING_COPY.custom.body}
                    </p>
                  </div>
                  <div className="shrink-0 sm:pt-6">
                    <a
                      href={UNIFIED_PRICING_COPY.custom.mailto}
                      data-testid="pricing-cta-custom"
                      className="inline-flex border border-[#181715]/25 bg-transparent px-5 py-2.5 text-sm font-medium text-[#181715] transition hover:border-[#181715] hover:bg-[#181715] hover:text-[#F7F4EE]"
                    >
                      {UNIFIED_PRICING_COPY.custom.cta}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 sm:mt-24">
          <ClassicalAnchorPlate
            src="/aesthetics/Greco-futurism/HHnTrjJbQAAOz7K.jpeg"
            alt="Curved white Mediterranean cliffside observatory overlooking twilight water"
            plateNumber="Plate III · Infrastructure"
            caption="Open-source software on your own stack; hosted or on-prem embeddings."
          />
        </div>
      </section>
    </MarketingPageShell>
  );
}
