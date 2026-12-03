import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  MarketingPageShell,
  SectionHeading,
} from "@/components/marketing/MarketingChrome";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MARKETING_HERO_SECONDARY_CTA_CLASS,
  MarketingDirectoryHero,
} from "@/components/marketing/MarketingDirectoryHero";
import { getAppOrigin } from "@/lib/app-url";
import {
  EMBED_CODING_AGENTS_PATH,
  EMBED_COPY,
  EMBED_DIRECTORY,
  EMBED_OPENAPI_PATH,
  EMBED_US_PATH,
  embedPublicUrls,
} from "@/lib/marketing/embed";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: `https://uncertain.systems${EMBED_US_PATH}`,
});

export const metadata: Metadata = {
  title: "Embed us",
  description: EMBED_COPY.lead[0],
  alternates: { canonical: `https://uncertain.systems${EMBED_US_PATH}` },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

const codeBlockClass =
  "mt-4 overflow-x-auto border border-[#111317]/20 bg-[#14171f] p-5 font-mono text-xs leading-relaxed text-[#e8ecf4] sm:text-sm";

export default function EmbedUsPage() {
  const urls = embedPublicUrls(getAppOrigin());

  return (
    <MarketingPageShell>
      <div data-embed-page>
        <MarketingDirectoryHero
          data-embed-hero
          eyebrows={[EMBED_COPY.eyebrow]}
          title={EMBED_COPY.title}
          directoryEyebrow={EMBED_COPY.directoryEyebrow}
          directoryTitle={EMBED_COPY.directoryTitle}
          directoryLead={EMBED_COPY.directoryLead}
          links={EMBED_DIRECTORY}
          marker="embed"
          actions={
            <>
              <Link href={EMBED_COPY.skillHref} className={MARKETING_HERO_PRIMARY_CTA_CLASS}>
                {EMBED_COPY.skillCta}
                <ArrowRight size={15} />
              </Link>
              <Link href={EMBED_COPY.docsHref} className={MARKETING_HERO_SECONDARY_CTA_CLASS}>
                {EMBED_COPY.docsCta}
              </Link>
            </>
          }
        >
          {EMBED_COPY.lead.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </MarketingDirectoryHero>

        <section
          id="agent"
          className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 sm:py-14`}
          data-embed-agent
        >
          <div className="arch-plate overflow-hidden">
            <div className="border-b border-[#111317]/14 p-6 sm:p-8">
              <SectionHeading
                index="01"
                eyebrow={EMBED_COPY.agent.eyebrow}
                title={EMBED_COPY.agent.title}
              />
              <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#4a4e57] sm:text-base">
                {EMBED_COPY.agent.body}
              </p>
            </div>
            <ol className="grid divide-y divide-[#111317]/14 md:grid-cols-3 md:divide-x md:divide-y-0">
              {EMBED_COPY.agent.steps.map((step, index) => (
                <li key={step.title} className="p-6 sm:p-7">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#1b4fd8]">
                    01.{index + 1}
                  </p>
                  <h3 className="mt-2.5 text-lg font-medium tracking-[-0.02em] text-[#111317]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-[1.65] text-[#4a4e57]">{step.body}</p>
                </li>
              ))}
            </ol>
            <ul className="space-y-2 border-t border-[#111317]/14 bg-[#f5f3ee]/70 px-6 py-5 font-mono text-xs text-[#4a4e57] sm:px-8 sm:text-sm">
              <li>
                Spec:{" "}
                <Link
                  href={EMBED_COPY.skillHref}
                  className="text-[#111317] underline decoration-[#111317]/30 underline-offset-4 hover:text-[#1b4fd8]"
                >
                  {urls.skillUrl}
                </Link>
              </li>
              <li>
                Coding agents:{" "}
                <Link
                  href={EMBED_CODING_AGENTS_PATH}
                  className="text-[#111317] underline decoration-[#111317]/30 underline-offset-4 hover:text-[#1b4fd8]"
                >
                  {urls.codingAgentsUrl}
                </Link>
              </li>
              <li>
                OpenAPI:{" "}
                <Link
                  href={EMBED_OPENAPI_PATH}
                  className="text-[#111317] underline decoration-[#111317]/30 underline-offset-4 hover:text-[#1b4fd8]"
                >
                  {urls.openApiUrl}
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <section
          id="mcp"
          className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 sm:py-14`}
          data-embed-mcp
        >
          <div className="arch-plate p-6 sm:p-8 lg:p-10">
            <SectionHeading
              index="02"
              eyebrow={EMBED_COPY.mcp.eyebrow}
              title={EMBED_COPY.mcp.title}
            />
            <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#4a4e57] sm:text-base">
              {EMBED_COPY.mcp.body}
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
              {EMBED_COPY.mcp.listHint}
            </p>
            <pre className={codeBlockClass} data-embed-mcp-endpoint>{`POST ${urls.mcpUrl}
Authorization: Bearer sk_…
Content-Type: application/json

{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }`}</pre>
            <pre className={codeBlockClass} data-embed-mcp-config>
              {urls.mcpConfig}
            </pre>
          </div>
        </section>

        <section
          id="rest"
          className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 sm:py-14`}
          data-embed-rest
        >
          <div className="arch-plate overflow-hidden">
            <div className="border-b border-[#111317]/14 p-6 sm:p-8">
              <SectionHeading
                index="03"
                eyebrow={EMBED_COPY.rest.eyebrow}
                title={EMBED_COPY.rest.title}
              />
              <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#4a4e57] sm:text-base">
                {EMBED_COPY.rest.body}
              </p>
            </div>
            <ul className="grid divide-y divide-[#111317]/14 md:grid-cols-3 md:divide-x md:divide-y-0">
              {EMBED_COPY.rest.families.map((family) => (
                <li key={family.path} className="p-6 sm:p-7">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1b4fd8]">
                    {family.path}
                  </p>
                  <h3 className="mt-2.5 text-lg font-medium tracking-[-0.02em] text-[#111317]">
                    {family.name}
                  </h3>
                  <p className="mt-2 text-sm leading-[1.65] text-[#4a4e57]">{family.body}</p>
                </li>
              ))}
            </ul>
            <div className="border-t border-[#111317]/14 bg-[#f5f3ee]/70 px-6 py-4 text-sm text-[#4a4e57] sm:px-8">
              Human reference:{" "}
              <Link
                href={EMBED_COPY.docsHref}
                className="font-mono text-xs text-[#111317] underline decoration-[#111317]/30 underline-offset-4 hover:text-[#1b4fd8]"
              >
                {urls.docsUrl}
              </Link>
            </div>
          </div>
        </section>

        <section
          id="lms"
          className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 sm:py-14`}
          data-embed-lms
        >
          <div className="arch-plate p-6 sm:p-8 lg:p-10">
            <SectionHeading
              index="04"
              eyebrow={EMBED_COPY.lms.eyebrow}
              title={EMBED_COPY.lms.title}
            />
            <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#4a4e57] sm:text-base">
              {EMBED_COPY.lms.body}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#6c717c]">
              {EMBED_COPY.lms.pasteHint}
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {EMBED_COPY.lms.enable.map((item) => (
                <li
                  key={item}
                  className="border border-[#1b4fd8]/25 bg-[#1b4fd8]/[0.05] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#1b4fd8]"
                >
                  {item}
                </li>
              ))}
            </ul>
            <dl
              className="mt-6 divide-y divide-[#111317]/14 border-y border-[#111317]/14"
              data-embed-lti-urls
            >
              {urls.ltiRows.map((row) => (
                <div
                  key={row.label}
                  className="grid gap-1 py-3.5 sm:grid-cols-12 sm:items-baseline"
                >
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c] sm:col-span-4">
                    {row.label}
                  </dt>
                  <dd className="break-all font-mono text-xs text-[#111317] sm:col-span-8">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section
          id="need"
          className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 pb-16 sm:py-14 sm:pb-20`}
          data-embed-need
        >
          <div className="arch-plate overflow-hidden">
            <div className="border-b border-[#111317]/14 p-6 sm:p-8">
              <SectionHeading
                index="05"
                eyebrow={EMBED_COPY.need.eyebrow}
                title={EMBED_COPY.need.title}
              />
            </div>
            <ul className="grid divide-y divide-[#111317]/14 md:grid-cols-2 md:divide-y-0">
              {EMBED_COPY.need.items.map((item, idx) => (
                <li
                  key={item.title}
                  className={`p-6 sm:p-7 ${idx % 2 === 1 ? "md:border-l md:border-[#111317]/14" : ""} ${
                    idx >= 2 ? "md:border-t md:border-[#111317]/14" : ""
                  }`}
                >
                  <h3 className="text-lg font-medium tracking-[-0.02em] text-[#111317]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-[1.65] text-[#4a4e57]">{item.body}</p>
                </li>
              ))}
            </ul>
            <div className="border-t border-[#111317]/14 bg-[#f5f3ee]/70 px-6 py-4 text-sm text-[#4a4e57] sm:px-8">
              Source:{" "}
              <a
                href={EMBED_COPY.githubHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-[#111317] underline decoration-[#111317]/30 underline-offset-4 hover:text-[#1b4fd8]"
              >
                {EMBED_COPY.githubHref}
              </a>
            </div>
          </div>
        </section>
      </div>
    </MarketingPageShell>
  );
}
