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
  "mt-4 overflow-x-auto rounded-[2px] border border-[#f2efe9]/[0.08] bg-[#131210] p-5 font-mono text-xs leading-relaxed text-[#e4dfd6] sm:text-sm";

export default function EmbedUsPage() {
  const urls = embedPublicUrls(getAppOrigin());

  return (
    <MarketingPageShell image="/aesthetics/Greco-futurism/HHnTrgVaQAAP-_3.jpeg">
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

        <section id="agent" className={`${MARKETING_SHELL} pt-10 sm:pt-14`} data-embed-agent>
          <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
            <SectionHeading eyebrow={EMBED_COPY.agent.eyebrow} title={EMBED_COPY.agent.title} />
            <p className="mt-5 max-w-2xl text-base leading-[1.7] text-[#a8a298]">
              {EMBED_COPY.agent.body}
            </p>
            <ol className="mt-8 grid gap-7 md:grid-cols-3">
              {EMBED_COPY.agent.steps.map((step, index) => (
                <li key={step.title}>
                  <p className="nocturne-kicker">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-2.5 text-lg font-medium tracking-[-0.015em] text-[#f2efe9]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-[1.7] text-[#a8a298]">{step.body}</p>
                </li>
              ))}
            </ol>
            <ul className="mt-8 space-y-2.5 border-t border-[#f2efe9]/[0.08] pt-6 font-mono text-xs text-[#8d877d] sm:text-sm">
              <li>
                Agent spec:{" "}
                <Link href={EMBED_COPY.skillHref} className="nocturne-link">
                  {urls.skillUrl}
                </Link>
              </li>
              <li>
                Coding agents:{" "}
                <Link href={EMBED_CODING_AGENTS_PATH} className="nocturne-link">
                  {urls.codingAgentsUrl}
                </Link>
              </li>
              <li>
                OpenAPI:{" "}
                <Link href={EMBED_OPENAPI_PATH} className="nocturne-link">
                  {urls.openApiUrl}
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <section id="mcp" className={`${MARKETING_SHELL} pt-10 sm:pt-14`} data-embed-mcp>
          <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
            <SectionHeading eyebrow={EMBED_COPY.mcp.eyebrow} title={EMBED_COPY.mcp.title} />
            <p className="mt-5 max-w-2xl text-base leading-[1.7] text-[#a8a298]">{EMBED_COPY.mcp.body}</p>
            <p className="nocturne-kicker-muted mt-5">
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

        <section id="rest" className={`${MARKETING_SHELL} pt-10 sm:pt-14`} data-embed-rest>
          <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
            <SectionHeading eyebrow={EMBED_COPY.rest.eyebrow} title={EMBED_COPY.rest.title} />
            <p className="mt-5 max-w-2xl text-base leading-[1.7] text-[#a8a298]">{EMBED_COPY.rest.body}</p>
            <ul className="mt-8 grid gap-7 md:grid-cols-3">
              {EMBED_COPY.rest.families.map((family) => (
                <li key={family.path}>
                  <p className="font-mono text-xs text-[#d2a464]/85">{family.path}</p>
                  <h3 className="mt-2.5 text-lg font-medium tracking-[-0.015em] text-[#f2efe9]">
                    {family.name}
                  </h3>
                  <p className="mt-2.5 text-sm leading-[1.7] text-[#a8a298]">{family.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-8 border-t border-[#f2efe9]/[0.08] pt-6 text-sm text-[#8d877d]">
              Human reference:{" "}
              <Link href={EMBED_COPY.docsHref} className="nocturne-link">
                {urls.docsUrl}
              </Link>
            </p>
          </div>
        </section>

        <section id="lms" className={`${MARKETING_SHELL} pt-10 sm:pt-14`} data-embed-lms>
          <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
            <SectionHeading eyebrow={EMBED_COPY.lms.eyebrow} title={EMBED_COPY.lms.title} />
            <p className="mt-5 max-w-2xl text-base leading-[1.7] text-[#a8a298]">{EMBED_COPY.lms.body}</p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#8d877d]">{EMBED_COPY.lms.pasteHint}</p>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {EMBED_COPY.lms.enable.map((item) => (
                <li
                  key={item}
                  className="rounded-[2px] border border-[#d2a464]/25 bg-[#d2a464]/[0.06] px-3 py-1.5 text-xs tracking-[0.06em] text-[#e4dfd6]"
                >
                  {item}
                </li>
              ))}
            </ul>
            <dl className="mt-8 divide-y divide-[#f2efe9]/[0.08] border-t border-[#f2efe9]/[0.08]" data-embed-lti-urls>
              {urls.ltiRows.map((row) => (
                <div key={row.label} className="grid gap-1 py-3.5 sm:grid-cols-12 sm:items-baseline">
                  <dt className="text-xs tracking-[0.06em] text-[#8d877d] sm:col-span-4">
                    {row.label}
                  </dt>
                  <dd className="break-all font-mono text-xs text-[#e4dfd6] sm:col-span-8">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="need" className={`${MARKETING_SHELL} pb-20 pt-10 sm:pb-28 sm:pt-14`} data-embed-need>
          <div className="nocturne-surface p-7 sm:p-10 lg:p-12">
            <SectionHeading eyebrow={EMBED_COPY.need.eyebrow} title={EMBED_COPY.need.title} />
            <ul className="mt-8 grid gap-7 md:grid-cols-2">
              {EMBED_COPY.need.items.map((item) => (
                <li key={item.title}>
                  <h3 className="text-lg font-medium tracking-[-0.015em] text-[#f2efe9]">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-[1.7] text-[#a8a298]">{item.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-8 border-t border-[#f2efe9]/[0.08] pt-6 text-sm text-[#8d877d]">
              Source:{" "}
              <a
                href={EMBED_COPY.githubHref}
                target="_blank"
                rel="noopener noreferrer"
                className="nocturne-link"
              >
                {EMBED_COPY.githubHref}
              </a>
            </p>
          </div>
        </section>
      </div>
    </MarketingPageShell>
  );
}
