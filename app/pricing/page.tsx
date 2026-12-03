import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  ArchitecturalPlate,
  MarketingPageShell,
} from "@/components/marketing/MarketingChrome";
import { UNIFIED_PRICING_COPY } from "@/lib/pricing/unified-copy";
import { MARKETING_SHELL } from "@/lib/marketing/shell";

export default function PricingPage() {
  return (
    <MarketingPageShell>
      <section className={`${MARKETING_SHELL} py-8 pb-16 sm:py-12 sm:pb-20`}>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-4">
            <div className="arch-plate p-6 sm:p-7">
              <div className="mb-5 inline-flex items-center gap-2 border border-[#5eb1ff]/35 bg-[#5eb1ff]/[0.1] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#5eb1ff]">
                00 · {UNIFIED_PRICING_COPY.eyebrow}
              </div>
              <h1 className="text-3xl font-medium leading-[1.06] tracking-[-0.03em] text-[#eef2f8] sm:text-4xl lg:text-[2.65rem]">
                {UNIFIED_PRICING_COPY.title}
              </h1>
              <p className="mt-5 text-[15px] leading-[1.68] text-[#a9b7cc]">
                {UNIFIED_PRICING_COPY.lead}
              </p>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2.5 border-t border-[#bad2f5]/14 pt-5 text-sm">
                <a
                  href={UNIFIED_PRICING_COPY.githubHref}
                  data-testid="pricing-github-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                >
                  {UNIFIED_PRICING_COPY.githubCta}
                </a>
                <Link
                  href={UNIFIED_PRICING_COPY.embeddingsHref}
                  data-testid="pricing-embeddings-link"
                  className="inline-flex items-center font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                >
                  {UNIFIED_PRICING_COPY.embeddingsCta}
                </Link>
                <a
                  href={UNIFIED_PRICING_COPY.academyHref}
                  data-testid="pricing-academy-k-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
                >
                  {UNIFIED_PRICING_COPY.academyCta}
                </a>
              </div>

              <p className="mt-5 font-mono text-[11px] leading-relaxed text-[#7e91ac]">
                {UNIFIED_PRICING_COPY.note}
              </p>
            </div>

            <ArchitecturalPlate
              plateNumber="PLATE III"
              label="AEGEAN PAVILION · GRECO-FUTURISM"
              src="/aesthetics/Greco-futurism/HHnTrjJbQAAOz7K.jpeg"
              alt="Cantilevered white Greco-futuristic cliff pavilion overlooking a dusk sea"
              aspectClass="aspect-[4/3]"
              priority
              sizes="(max-width: 1024px) 100vw, 33vw"
              caption="Open-source foundation. Transparent institutional rates."
            />
          </div>

          <div data-testid="pricing-layout" className="w-full lg:col-span-8">
            <div className="arch-plate overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#bad2f5]/14 bg-[#0e192b] px-6 py-3">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#eef2f8]">
                  SCHEDULE OF PLANS · EUR
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7e91ac]">
                  05 OPTIONS
                </span>
              </div>

              <div
                data-testid="pricing-plans"
                className="divide-y divide-[#bad2f5]/14"
              >
                {UNIFIED_PRICING_COPY.offers.map((offer, idx) => {
                  const external = offer.href.startsWith("http");
                  const isFeatured = offer.id === "embeddings";
                  return (
                    <div
                      key={offer.id}
                      id={offer.id}
                      data-testid={`pricing-sku-${offer.id}`}
                      className={`grid gap-5 p-6 sm:p-7 md:grid-cols-12 md:items-center ${
                        isFeatured ? "bg-[#5eb1ff]/[0.06]" : "bg-[#0b1424]"
                      }`}
                    >
                      <div className="min-w-0 md:col-span-8">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#5eb1ff]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="h-[1px] w-3 bg-[#bad2f5]/30" aria-hidden />
                          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7e91ac]">
                            {offer.cadence}
                          </span>
                        </div>
                        <h2 className="mt-2 text-xl font-medium tracking-[-0.02em] text-[#eef2f8]">
                          {offer.name}
                        </h2>
                        <p className="mt-1.5 font-mono text-sm font-medium text-[#eef2f8]">
                          {offer.priceLabel}
                        </p>
                        <p className="mt-2.5 text-sm leading-[1.65] text-[#a9b7cc]">
                          {offer.body}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-3 md:col-span-4 md:justify-end">
                        {offer.secondaryHref && offer.secondaryCta ? (
                          <Link
                            href={offer.secondaryHref}
                            className="text-sm font-medium text-[#a9b7cc] underline decoration-[#bad2f5]/30 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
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
                          className={
                            isFeatured
                              ? "arch-btn-primary text-sm"
                              : "arch-btn-secondary text-sm"
                          }
                        >
                          {offer.cta}
                          <ArrowRight size={14} />
                        </a>
                      </div>
                    </div>
                  );
                })}

                <div id="mapping">
                  <div
                    id="custom"
                    data-testid="pricing-sku-custom"
                    className="grid gap-5 bg-[#0e192b]/70 p-6 sm:p-7 md:grid-cols-12 md:items-center"
                  >
                    <div className="min-w-0 md:col-span-8">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#5eb1ff]">
                          05
                        </span>
                        <span className="h-[1px] w-3 bg-[#bad2f5]/30" aria-hidden />
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7e91ac]">
                          {UNIFIED_PRICING_COPY.custom.cadence}
                        </span>
                      </div>
                      <h2 className="mt-2 text-xl font-medium tracking-[-0.02em] text-[#eef2f8]">
                        {UNIFIED_PRICING_COPY.custom.name}
                      </h2>
                      <p className="mt-1.5 font-mono text-sm font-medium text-[#eef2f8]">
                        {UNIFIED_PRICING_COPY.custom.priceLabel}
                      </p>
                      <p className="mt-2.5 text-sm leading-[1.65] text-[#a9b7cc]">
                        {UNIFIED_PRICING_COPY.custom.body}
                      </p>
                    </div>
                    <div className="flex md:col-span-4 md:justify-end">
                      <a
                        href={UNIFIED_PRICING_COPY.custom.mailto}
                        data-testid="pricing-cta-custom"
                        className="arch-btn-secondary text-sm"
                      >
                        {UNIFIED_PRICING_COPY.custom.cta}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
