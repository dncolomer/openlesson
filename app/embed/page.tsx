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
  "mt-3 overflow-x-auto border border-white/20 bg-black p-4 font-mono text-xs text-zinc-300 sm:text-sm";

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

        <section id="agent" className={`${MARKETING_SHELL} pt-3`} data-embed-agent>
          <div className="console-copy p-5 sm:p-6 lg:p-7">
            <SectionHeading eyebrow={EMBED_COPY.agent.eyebrow} title={EMBED_COPY.agent.title} />
            <p className="mt-4 text-base leading-relaxed text-zinc-400 sm:text-lg">
              {EMBED_COPY.agent.body}
            </p>
            <ol className="mt-6 grid gap-5 md:grid-cols-3">
              {EMBED_COPY.agent.steps.map((step, index) => (
                <li key={step.title}>
                  <p className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-2 text-lg font-medium tracking-[-0.4px] text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{step.body}</p>
                </li>
              ))}
            </ol>
            <ul className="mt-6 space-y-2 font-mono text-xs text-zinc-400 sm:text-sm">
              <li>
                Skill:{" "}
                <Link href={EMBED_COPY.skillHref} className="text-zinc-200 underline decoration-zinc-700 underline-offset-4">
                  {urls.skillUrl}
                </Link>
              </li>
              <li>
                Coding agents:{" "}
                <Link
                  href={EMBED_CODING_AGENTS_PATH}
                  className="text-zinc-200 underline decoration-zinc-700 underline-offset-4"
                >
                  {urls.codingAgentsUrl}
                </Link>
              </li>
              <li>
                OpenAPI:{" "}
                <Link href={EMBED_OPENAPI_PATH} className="text-zinc-200 underline decoration-zinc-700 underline-offset-4">
                  {urls.openApiUrl}
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <section id="mcp" className={`${MARKETING_SHELL} pt-3`} data-embed-mcp>
          <div className="console-copy p-5 sm:p-6 lg:p-7">
            <SectionHeading eyebrow={EMBED_COPY.mcp.eyebrow} title={EMBED_COPY.mcp.title} />
            <p className="mt-4 text-base leading-relaxed text-zinc-400 sm:text-lg">{EMBED_COPY.mcp.body}</p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">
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

        <section id="rest" className={`${MARKETING_SHELL} pt-3`} data-embed-rest>
          <div className="console-copy p-5 sm:p-6 lg:p-7">
            <SectionHeading eyebrow={EMBED_COPY.rest.eyebrow} title={EMBED_COPY.rest.title} />
            <p className="mt-4 text-base leading-relaxed text-zinc-400 sm:text-lg">{EMBED_COPY.rest.body}</p>
            <ul className="mt-6 grid gap-5 md:grid-cols-3">
              {EMBED_COPY.rest.families.map((family) => (
                <li key={family.path}>
                  <p className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">{family.path}</p>
                  <h3 className="mt-2 text-lg font-medium tracking-[-0.4px] text-white">{family.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{family.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-zinc-500">
              Human reference:{" "}
              <Link href={EMBED_COPY.docsHref} className="text-zinc-200 underline decoration-zinc-700 underline-offset-4">
                {urls.docsUrl}
              </Link>
            </p>
          </div>
        </section>

        <section id="lms" className={`${MARKETING_SHELL} pt-3`} data-embed-lms>
          <div className="console-copy p-5 sm:p-6 lg:p-7">
            <SectionHeading eyebrow={EMBED_COPY.lms.eyebrow} title={EMBED_COPY.lms.title} />
            <p className="mt-4 text-base leading-relaxed text-zinc-400 sm:text-lg">{EMBED_COPY.lms.body}</p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-500">{EMBED_COPY.lms.pasteHint}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {EMBED_COPY.lms.enable.map((item) => (
                <li key={item} className="console-chip rounded-none px-3 py-1 font-mono text-[10px] tracking-[1.6px] text-zinc-400">
                  {item}
                </li>
              ))}
            </ul>
            <dl className="mt-6 divide-y divide-white/10 border-t border-white/10" data-embed-lti-urls>
              {urls.ltiRows.map((row) => (
                <div key={row.label} className="grid gap-1 py-3 sm:grid-cols-12 sm:items-baseline">
                  <dt className="font-mono text-[10px] uppercase tracking-[1.6px] text-zinc-500 sm:col-span-4">
                    {row.label}
                  </dt>
                  <dd className="break-all font-mono text-xs text-zinc-200 sm:col-span-8">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="need" className={`${MARKETING_SHELL} pb-12 pt-3 sm:pb-14`} data-embed-need>
          <div className="console-copy p-5 sm:p-6 lg:p-7">
            <SectionHeading eyebrow={EMBED_COPY.need.eyebrow} title={EMBED_COPY.need.title} />
            <ul className="mt-6 grid gap-5 md:grid-cols-2">
              {EMBED_COPY.need.items.map((item) => (
                <li key={item.title}>
                  <h3 className="text-lg font-medium tracking-[-0.4px] text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-zinc-500">
              Source:{" "}
              <a
                href={EMBED_COPY.githubHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-200 underline decoration-zinc-700 underline-offset-4"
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
