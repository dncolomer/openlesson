import Link from "next/link";
import { LandingNav } from "@/components/LandingNav";
import { Footer } from "@/components/Footer";
import { UNIFIED_PRICING_COPY } from "@/lib/pricing/unified-copy";
import { PublicConsoleWash, PublicPageField } from "@/components/ui/console-frame";
import { MARKETING_SHELL } from "@/lib/marketing/shell";

export default function PricingPage() {
  return (
    <main
      data-console-frame=""
      className="relative min-h-screen bg-[#111110] text-[#e8e4dc] selection:bg-[#d2a464]/30 selection:text-[#f2efe9]"
    >
      <PublicPageField image="/aesthetics/Greco-futurism/HHnTrjJbQAAOz7K.jpeg" />
      <PublicConsoleWash />
      <div className="relative z-10 flex min-h-screen flex-col">
        <LandingNav />
        <section className={`${MARKETING_SHELL} flex-1 py-12 sm:py-16 lg:py-20`}>
          <div className="nocturne-surface p-7 sm:p-10 lg:p-14">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-4">
                <p className="nocturne-kicker mb-5">{UNIFIED_PRICING_COPY.eyebrow}</p>
                <h1 className="text-4xl font-normal leading-[1.08] tracking-[-0.03em] text-[#f2efe9] sm:text-5xl">
                  {UNIFIED_PRICING_COPY.title}
                </h1>
                <p className="mt-6 text-base leading-[1.7] text-[#a8a298]">
                  {UNIFIED_PRICING_COPY.lead}
                </p>
                <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5 text-sm">
                  <a
                    href={UNIFIED_PRICING_COPY.githubHref}
                    data-testid="pricing-github-link"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nocturne-link inline-flex items-center"
                  >
                    {UNIFIED_PRICING_COPY.githubCta}
                  </a>
                  <Link
                    href={UNIFIED_PRICING_COPY.embeddingsHref}
                    data-testid="pricing-embeddings-link"
                    className="nocturne-link inline-flex items-center"
                  >
                    {UNIFIED_PRICING_COPY.embeddingsCta}
                  </Link>
                  <a
                    href={UNIFIED_PRICING_COPY.academyHref}
                    data-testid="pricing-academy-k-link"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nocturne-link inline-flex items-center"
                  >
                    {UNIFIED_PRICING_COPY.academyCta}
                  </a>
                </div>
                <p className="mt-7 text-sm text-[#7a756d]">{UNIFIED_PRICING_COPY.note}</p>
              </div>

              <div data-testid="pricing-layout" className="w-full lg:col-span-8">
                <div
                  data-testid="pricing-plans"
                  className="divide-y divide-[#f2efe9]/[0.08] border-y border-[#f2efe9]/[0.08]"
                >
                  {UNIFIED_PRICING_COPY.offers.map((offer) => {
                    const external = offer.href.startsWith("http");
                    return (
                      <div
                        key={offer.id}
                        id={offer.id}
                        data-testid={`pricing-sku-${offer.id}`}
                        className="flex flex-col gap-5 py-7 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 max-w-xl">
                          <h2 className="text-xl font-medium tracking-[-0.015em] text-[#f2efe9]">
                            {offer.name}
                          </h2>
                          <p className="mt-1.5 text-sm font-medium text-[#d2a464]">
                            {offer.priceLabel}{" "}
                            <span className="font-normal text-[#8d877d]">· {offer.cadence}</span>
                          </p>
                          <p className="mt-2.5 text-sm leading-[1.7] text-[#a8a298]">
                            {offer.body}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-4">
                          {offer.secondaryHref && offer.secondaryCta ? (
                            <Link
                              href={offer.secondaryHref}
                              className="nocturne-link text-sm"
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
                            className="nocturne-btn-secondary !min-h-10 !px-4 !py-2"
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
                      className="flex flex-col gap-5 py-7 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 max-w-xl">
                        <h2 className="text-xl font-medium tracking-[-0.015em] text-[#f2efe9]">
                          {UNIFIED_PRICING_COPY.custom.name}
                        </h2>
                        <p className="mt-1.5 text-sm font-medium text-[#d2a464]">
                          {UNIFIED_PRICING_COPY.custom.priceLabel}{" "}
                          <span className="font-normal text-[#8d877d]">
                            · {UNIFIED_PRICING_COPY.custom.cadence}
                          </span>
                        </p>
                        <p className="mt-2.5 text-sm leading-[1.7] text-[#a8a298]">
                          {UNIFIED_PRICING_COPY.custom.body}
                        </p>
                      </div>
                      <a
                        href={UNIFIED_PRICING_COPY.custom.mailto}
                        data-testid="pricing-cta-custom"
                        className="nocturne-btn-primary shrink-0 !min-h-10 !px-4 !py-2"
                      >
                        {UNIFIED_PRICING_COPY.custom.cta}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    </main>
  );
}
