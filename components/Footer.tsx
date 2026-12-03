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

export function Footer({ tone = "classical" }: { tone?: "classical" | "dark" }) {
  const { t } = useI18n();
  const currentYear = new Date().getFullYear();
  const isDark = tone === "dark";

  return (
    <footer
      className={
        isDark
          ? "mt-auto border-t border-neutral-900 bg-[#050505]"
          : "mt-auto border-t border-[#181715]/12 bg-[#EFEAE0]"
      }
    >
      <div className="mx-auto w-full max-w-[82rem] px-5 py-14 sm:px-6 lg:py-16 xl:px-8">
        <div
          className={`grid grid-cols-2 gap-10 pb-12 md:grid-cols-12 ${
            isDark ? "border-b border-neutral-900" : "border-b border-[#181715]/12"
          }`}
        >
          <div className="col-span-2 md:col-span-4">
            <BrandLogo
              size={24}
              nameClassName={
                isDark
                  ? "text-sm font-medium text-neutral-300"
                  : "font-display text-xl font-medium text-[#181715]"
              }
            />
            <p
              className={`mt-4 max-w-xs text-sm leading-relaxed ${
                isDark ? "text-neutral-500" : "text-[#4A4640]"
              }`}
            >
              {t("footer.seoBlurb")}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href="https://x.com/uncertainsys"
                target="_blank"
                rel="noopener noreferrer"
                className={
                  isDark
                    ? "inline-flex items-center gap-2 text-xs text-neutral-400 transition-colors hover:text-white"
                    : "inline-flex items-center gap-2 text-xs font-medium text-[#4A4640] underline decoration-[#181715]/25 underline-offset-4 transition-colors hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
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
                  isDark
                    ? "inline-flex items-center gap-2 text-xs text-neutral-400 transition-colors hover:text-white"
                    : "inline-flex items-center gap-2 text-xs font-medium text-[#4A4640] underline decoration-[#181715]/25 underline-offset-4 transition-colors hover:text-[#8C4F32] hover:decoration-[#8C4F32]"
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
              className={`font-mono-editorial mb-4 text-[11px] uppercase tracking-[0.2em] ${
                isDark ? "text-neutral-400" : "text-[#787166]"
              }`}
            >
              {t("footer.product")}
            </h3>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={
                      isDark
                        ? "text-sm text-neutral-500 transition-colors hover:text-white"
                        : "text-sm text-[#4A4640] transition-colors hover:text-[#181715]"
                    }
                  >
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3
              className={`font-mono-editorial mb-4 text-[11px] uppercase tracking-[0.2em] ${
                isDark ? "text-neutral-400" : "text-[#787166]"
              }`}
            >
              {t("footer.resources")}
            </h3>
            <ul className="space-y-2.5">
              {resourceLinks.map((link) => (
                <li key={link.href}>
                  {link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        isDark
                          ? "text-sm text-neutral-500 transition-colors hover:text-white"
                          : "text-sm text-[#4A4640] transition-colors hover:text-[#181715]"
                      }
                    >
                      {t(link.labelKey)}
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      className={
                        isDark
                          ? "text-sm text-neutral-500 transition-colors hover:text-white"
                          : "text-sm text-[#4A4640] transition-colors hover:text-[#181715]"
                      }
                    >
                      {t(link.labelKey)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3
              className={`font-mono-editorial mb-4 text-[11px] uppercase tracking-[0.2em] ${
                isDark ? "text-neutral-400" : "text-[#787166]"
              }`}
            >
              {t("footer.legal")}
            </h3>
            <ul className="space-y-2.5">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={
                      isDark
                        ? "text-sm text-neutral-500 transition-colors hover:text-white"
                        : "text-sm text-[#4A4640] transition-colors hover:text-[#181715]"
                    }
                  >
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-2 pt-7 sm:flex-row sm:items-center">
          <p className={`text-xs ${isDark ? "text-neutral-600" : "text-[#787166]"}`}>
            &copy; {currentYear} {t("footer.copyright")}
          </p>
          <p
            className={`font-mono-editorial text-[10px] uppercase tracking-[0.2em] ${
              isDark ? "text-neutral-700" : "text-[#787166]"
            }`}
          >
            {t("footer.tagline")}
          </p>
        </div>
      </div>
    </footer>
  );
}
