import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageShell, SectionHeading } from "@/components/marketing/MarketingChrome";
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
  "font-mono-editorial mt-5 overflow-x-auto bg-[#181715] p-5 text-xs leading-relaxed text-[#F2EFE9] sm:text-sm";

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
                <ArrowRight className="ml-2" size={16} />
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
          className="border-t border-[#181715]/10 py-16 sm:py-24"
          data-embed-agent
        >
          <div className={MARKETING_SHELL}>
            <SectionHeading eyebrow={EMBED_COPY.agent.eyebrow} title={EMBED_COPY.agent.title} />
            <p className="mt-5 max-w-3xl text-[16px] leading-[1.7] text-[#4A4640]">
              {EMBED_COPY.agent.body}
            </p>
            <ol className="mt-10 grid gap-10 border-t border-[#181715]/12 pt-10 md:grid-cols-3">
              {EMBED_COPY.agent.steps.map((step, index) => (
                <li key={step.title}>
                  <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="font-display mt-2.5 text-2xl font-normal text-[#181715]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-[1.7] text-[#4A4640]">{step.body}</p>
                </li>
              ))}
            </ol>
            <ul className="font-mono-editorial mt-10 space-y-2 border-t border-[#181715]/10 pt-6 text-xs text-[#787166] sm:text-sm">
              <li>
                Specification:{" "}
                <Link
                  href={EMBED_COPY.skillHref}
                  className="text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 hover:text-[#8C4F32]"
                >
                  {urls.skillUrl}
                </Link>
              </li>
              <li>
                Coding agents:{" "}
                <Link
                  href={EMBED_CODING_AGENTS_PATH}
                  className="text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 hover:text-[#8C4F32]"
                >
                  {urls.codingAgentsUrl}
                </Link>
              </li>
              <li>
                OpenAPI:{" "}
                <Link
                  href={EMBED_OPENAPI_PATH}
                  className="text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 hover:text-[#8C4F32]"
                >
                  {urls.openApiUrl}
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <section
          id="mcp"
          className="border-t border-[#181715]/10 bg-[#FAF8F4] py-16 sm:py-24"
          data-embed-mcp
        >
          <div className={MARKETING_SHELL}>
            <SectionHeading eyebrow={EMBED_COPY.mcp.eyebrow} title={EMBED_COPY.mcp.title} />
            <p className="mt-5 max-w-3xl text-[16px] leading-[1.7] text-[#4A4640]">
              {EMBED_COPY.mcp.body}
            </p>
            <p className="font-mono-editorial mt-4 text-[11px] uppercase tracking-[0.2em] text-[#8C4F32]">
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
          className="border-t border-[#181715]/10 py-16 sm:py-24"
          data-embed-rest
        >
          <div className={MARKETING_SHELL}>
            <SectionHeading eyebrow={EMBED_COPY.rest.eyebrow} title={EMBED_COPY.rest.title} />
            <p className="mt-5 max-w-3xl text-[16px] leading-[1.7] text-[#4A4640]">
              {EMBED_COPY.rest.body}
            </p>
            <ul className="mt-10 grid gap-10 border-t border-[#181715]/12 pt-10 md:grid-cols-3">
              {EMBED_COPY.rest.families.map((family) => (
                <li key={family.path}>
                  <p className="font-mono-editorial text-[10px] uppercase tracking-[0.18em] text-[#8C4F32]">
                    {family.path}
                  </p>
                  <h3 className="font-display mt-2.5 text-2xl font-normal text-[#181715]">
                    {family.name}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-[1.7] text-[#4A4640]">{family.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-8 text-sm text-[#787166]">
              Human reference:{" "}
              <Link
                href={EMBED_COPY.docsHref}
                className="font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 hover:text-[#8C4F32]"
              >
                {urls.docsUrl}
              </Link>
            </p>
          </div>
        </section>

        <section
          id="lms"
          className="border-t border-[#181715]/10 bg-[#EFEAE0]/55 py-16 sm:py-24"
          data-embed-lms
        >
          <div className={MARKETING_SHELL}>
            <SectionHeading eyebrow={EMBED_COPY.lms.eyebrow} title={EMBED_COPY.lms.title} />
            <p className="mt-5 max-w-3xl text-[16px] leading-[1.7] text-[#4A4640]">
              {EMBED_COPY.lms.body}
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#787166]">
              {EMBED_COPY.lms.pasteHint}
            </p>
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {EMBED_COPY.lms.enable.map((item) => (
                <li
                  key={item}
                  className="font-mono-editorial border border-[#181715]/15 bg-[#FAF8F4] px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#4A4640]"
                >
                  {item}
                </li>
              ))}
            </ul>
            <dl
              className="mt-8 divide-y divide-[#181715]/12 border-y border-[#181715]/15"
              data-embed-lti-urls
            >
              {urls.ltiRows.map((row) => (
                <div key={row.label} className="grid gap-1 py-4 sm:grid-cols-12 sm:items-baseline">
                  <dt className="font-mono-editorial text-[10px] uppercase tracking-[0.18em] text-[#787166] sm:col-span-4">
                    {row.label}
                  </dt>
                  <dd className="font-mono-editorial break-all text-xs text-[#181715] sm:col-span-8">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section
          id="need"
          className={`${MARKETING_SHELL} py-16 sm:py-24`}
          data-embed-need
        >
          <SectionHeading eyebrow={EMBED_COPY.need.eyebrow} title={EMBED_COPY.need.title} />
          <ul className="mt-10 grid gap-10 border-t border-[#181715]/12 pt-10 md:grid-cols-2">
            {EMBED_COPY.need.items.map((item) => (
              <li key={item.title} className="border-b border-[#181715]/10 pb-6">
                <h3 className="font-display text-2xl font-normal text-[#181715]">{item.title}</h3>
                <p className="mt-2.5 text-[15px] leading-[1.7] text-[#4A4640]">{item.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-[#787166]">
            Source:{" "}
            <a
              href={EMBED_COPY.githubHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 hover:text-[#8C4F32]"
            >
              {EMBED_COPY.githubHref}
            </a>
          </p>
        </section>
      </div>
    </MarketingPageShell>
  );
}
