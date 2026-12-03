"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import {
  EMBED_US_PATH,
  EMBEDDINGS_API_PATH,
  KNOWLEDGE_VERIFICATION_PATH,
  PROOF_OF_WORK_PATH,
} from "@/lib/marketing/paths";
import { useI18n } from "@/lib/i18n";

const productLinks = [
  { labelKey: "footer.knowledgeVerification", href: KNOWLEDGE_VERIFICATION_PATH },
  { labelKey: "footer.proofOfWork", href: PROOF_OF_WORK_PATH },
  { labelKey: "footer.embedUs", href: EMBED_US_PATH },
  { labelKey: "footer.embeddingsApi", href: EMBEDDINGS_API_PATH },
  { labelKey: "footer.useCases", href: "/use-cases" },
  { labelKey: "footer.pricing", href: "/pricing" },
  { labelKey: "footer.science", href: "/science" },
  { labelKey: "footer.researchPartners", href: "/research-partners" },
  { labelKey: "footer.agenticApi", href: "/docs/proof-of-work-api" },
  { labelKey: "footer.skillFile", href: "/skill.md" },
  { labelKey: "footer.codingAgents", href: "/coding-agents.md" },
];

const resourceLinks = [
  { labelKey: "footer.github", href: "https://github.com/dncolomer/openlesson", external: true as const },
];

const legalLinks = [
  { labelKey: "footer.privacy", href: "/privacy" },
  { labelKey: "footer.terms", href: "/terms" },
  { labelKey: "footer.cookies", href: "/cookies" },
  { labelKey: "footer.legalNotice", href: "/legal" },
];

export function Footer({ variant = "arch" }: { variant?: "arch" | "light" | "dark" }) {
  const { t } = useI18n();
  const currentYear = new Date().getFullYear();
  const isConsoleDark = variant === "dark";

  return (
    <footer
      className={
        isConsoleDark
          ? "mt-auto border-t border-neutral-900 bg-[#050505]"
          : "mt-auto border-t border-[#bad2f5]/14 bg-[#050a13]"
      }
    >
      <div className="mx-auto w-full max-w-[96rem] px-4 py-12 sm:px-6 xl:px-8">
        <div
          className={`grid grid-cols-2 gap-8 pb-10 md:grid-cols-12 ${
            isConsoleDark ? "border-b border-neutral-900" : "border-b border-[#bad2f5]/14"
          }`}
        >
          <div className="col-span-2 md:col-span-4">
            <BrandLogo
              size={24}
              nameClassName={
                isConsoleDark
                  ? "text-sm font-medium text-neutral-300"
                  : "arch-display text-sm font-semibold tracking-[-0.02em] text-[#eef2f8]"
              }
            />
            <p
              className={`mt-3.5 max-w-xs text-sm leading-relaxed ${
                isConsoleDark ? "text-neutral-500" : "text-[#a9b7cc]"
              }`}
            >
              {t("footer.seoBlurb")}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href="https://x.com/uncertainsys"
                target="_blank"
                rel="noopener noreferrer"
                className={
                  isConsoleDark
                    ? "inline-flex items-center gap-2 border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-400 transition hover:bg-neutral-900 hover:text-white"
                    : "inline-flex items-center gap-2 border border-[#bad2f5]/20 bg-[#0b1424] px-3 py-1.5 font-mono text-[11px] text-[#eef2f8] transition hover:border-[#5eb1ff] hover:text-[#5eb1ff]"
                }
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                {t("footer.twitter")}
              </a>
              <a
                href="mailto:daniel@uncertain.systems"
                className={
                  isConsoleDark
                    ? "inline-flex items-center gap-2 border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-400 transition hover:bg-neutral-900 hover:text-white"
                    : "inline-flex items-center gap-2 border border-[#bad2f5]/20 bg-[#0b1424] px-3 py-1.5 font-mono text-[11px] text-[#eef2f8] transition hover:border-[#5eb1ff] hover:text-[#5eb1ff]"
                }
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                {t("footer.email")}
              </a>
            </div>
          </div>

          <div className="col-span-2 md:col-span-4">
            <h3
              className={`mb-4 font-mono text-[10px] uppercase tracking-[0.18em] ${
                isConsoleDark ? "text-neutral-400" : "text-[#7e91ac]"
              }`}
            >
              01 · {t("footer.product")}
            </h3>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`text-sm transition ${
                      isConsoleDark
                        ? "text-neutral-500 hover:text-white"
                        : "text-[#a9b7cc] hover:text-[#5eb1ff]"
                    }`}
                  >
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3
              className={`mb-4 font-mono text-[10px] uppercase tracking-[0.18em] ${
                isConsoleDark ? "text-neutral-400" : "text-[#7e91ac]"
              }`}
            >
              02 · {t("footer.resources")}
            </h3>
            <ul className="space-y-2.5">
              {resourceLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`text-sm transition ${
                      isConsoleDark
                        ? "text-neutral-500 hover:text-white"
                        : "text-[#a9b7cc] hover:text-[#5eb1ff]"
                    }`}
                  >
                    {t(link.labelKey)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3
              className={`mb-4 font-mono text-[10px] uppercase tracking-[0.18em] ${
                isConsoleDark ? "text-neutral-400" : "text-[#7e91ac]"
              }`}
            >
              03 · {t("footer.legal")}
            </h3>
            <ul className="space-y-2.5">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`text-sm transition ${
                      isConsoleDark
                        ? "text-neutral-500 hover:text-white"
                        : "text-[#a9b7cc] hover:text-[#5eb1ff]"
                    }`}
                  >
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-2 pt-6 sm:flex-row sm:items-center">
          <p className={`font-mono text-[11px] ${isConsoleDark ? "text-neutral-600" : "text-[#7e91ac]"}`}>
            &copy; {currentYear} {t("footer.copyright")}
          </p>
          <p
            className={`font-mono text-[10px] uppercase tracking-[0.18em] ${
              isConsoleDark ? "text-neutral-700" : "text-[#7e91ac]"
            }`}
          >
            {t("footer.tagline")}
          </p>
        </div>
      </div>
    </footer>
  );
}
