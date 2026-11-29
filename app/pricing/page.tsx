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
      className="relative min-h-screen border border-white/40 bg-[#0e1c2c] text-zinc-200"
    >
      <PublicPageField image="/aesthetics/Greco-futurism/HHnTrjJbQAAOz7K.jpeg" />
      <PublicConsoleWash />
      <div className="relative z-10 flex min-h-screen flex-col">
        <LandingNav />
        <section className={`${MARKETING_SHELL} flex-1 py-8 sm:py-10`}>
          <div className="console-copy p-5 sm:p-8 lg:p-10">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-4">
                <div className="console-chip mb-8 inline-block rounded-none px-3 py-1 font-mono text-[10px] uppercase tracking-[2px] text-neutral-500">
                  {UNIFIED_PRICING_COPY.eyebrow}
                </div>
                <h1 className="text-4xl font-medium leading-[1.05] tracking-[-2px] text-white sm:text-5xl">
                  {UNIFIED_PRICING_COPY.title}
                </h1>
                <p className="mt-5 text-base leading-relaxed text-neutral-400 sm:text-lg">
                  {UNIFIED_PRICING_COPY.lead}
                </p>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <a
                    href={UNIFIED_PRICING_COPY.githubHref}
                    data-testid="pricing-github-link"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-neutral-200 underline decoration-neutral-700 underline-offset-4 hover:text-white"
                  >
                    {UNIFIED_PRICING_COPY.githubCta}
                  </a>
                  <Link
                    href={UNIFIED_PRICING_COPY.embeddingsHref}
                    data-testid="pricing-embeddings-link"
                    className="inline-flex items-center text-neutral-200 underline decoration-neutral-700 underline-offset-4 hover:text-white"
                  >
                    {UNIFIED_PRICING_COPY.embeddingsCta}
                  </Link>
                  <a
                    href={UNIFIED_PRICING_COPY.academyHref}
                    data-testid="pricing-academy-k-link"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-neutral-200 underline decoration-neutral-700 underline-offset-4 hover:text-white"
                  >
                    {UNIFIED_PRICING_COPY.academyCta}
                  </a>
                </div>
                <p className="mt-6 text-sm text-neutral-500">{UNIFIED_PRICING_COPY.note}</p>
              </div>

              <div data-testid="pricing-layout" className="w-full lg:col-span-8">
                <div
                  data-testid="pricing-plans"
                  className="divide-y divide-neutral-800 border-y border-neutral-800"
                >
                  {UNIFIED_PRICING_COPY.offers.map((offer) => {
                    const external = offer.href.startsWith("http");
                    return (
                      <div
                        key={offer.id}
                        id={offer.id}
                        data-testid={`pricing-sku-${offer.id}`}
                        className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <h2 className="text-lg font-medium text-white">{offer.name}</h2>
                          <p className="mt-1 text-sm text-neutral-500">
                            {offer.priceLabel} · {offer.cadence}
                          </p>
                          <p className="mt-1 text-sm text-neutral-400">{offer.body}</p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-3">
                          {offer.secondaryHref && offer.secondaryCta ? (
                            <Link
                              href={offer.secondaryHref}
                              className="text-sm text-neutral-300 underline decoration-neutral-700 underline-offset-4 transition hover:text-white"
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
                            className="rounded-none border border-neutral-600 px-4 py-2 text-sm font-medium text-neutral-200 transition hover:border-neutral-400"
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
                      className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <h2 className="text-lg font-medium text-white">
                          {UNIFIED_PRICING_COPY.custom.name}
                        </h2>
                        <p className="mt-1 text-sm text-neutral-500">
                          {UNIFIED_PRICING_COPY.custom.priceLabel} · {UNIFIED_PRICING_COPY.custom.cadence}
                        </p>
                        <p className="mt-1 text-sm text-neutral-400">
                          {UNIFIED_PRICING_COPY.custom.body}
                        </p>
                      </div>
                      <a
                        href={UNIFIED_PRICING_COPY.custom.mailto}
                        data-testid="pricing-cta-custom"
                        className="shrink-0 rounded-none border border-neutral-600 px-4 py-2 text-sm font-medium text-neutral-200 transition hover:border-neutral-400"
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
