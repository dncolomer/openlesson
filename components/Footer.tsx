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

export function Footer() {
  const { t } = useI18n();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-[#f2efe9]/[0.07] bg-[#0e0e0d]">
      <div className="mx-auto w-full max-w-[82rem] px-5 py-14 sm:px-8 xl:px-10">
        <div className="grid grid-cols-2 gap-10 border-b border-[#f2efe9]/[0.07] pb-10 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <BrandLogo
              size={24}
              nameClassName="text-sm font-medium text-[#e4dfd6]"
            />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#7a756d]">
              {t('footer.seoBlurb')}
            </p>
          </div>

          <div>
            <h3 className="nocturne-kicker-muted mb-4">
              {t('footer.product')}
            </h3>
            <ul className="space-y-3">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-[#989288] transition-colors hover:text-[#f2efe9]">
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="nocturne-kicker-muted mb-4">
              {t('footer.resources')}
            </h3>
            <ul className="space-y-3">
              {resourceLinks.map((link) => (
                <li key={link.href}>
                  {link.external ? (
                    <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-sm text-[#989288] transition-colors hover:text-[#f2efe9]">
                      {t(link.labelKey)}
                    </a>
                  ) : (
                    <Link href={link.href} className="text-sm text-[#989288] transition-colors hover:text-[#f2efe9]">
                      {t(link.labelKey)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="nocturne-kicker-muted mb-4">
              {t('footer.legal')}
            </h3>
            <ul className="space-y-3">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-[#989288] transition-colors hover:text-[#f2efe9]">
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-8">
          <div className="flex flex-wrap items-center gap-3">
            <a href="https://x.com/uncertainsys" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-[2px] border border-[#f2efe9]/10 bg-[#161513] px-3.5 py-1.5 text-xs font-medium text-[#a8a298] transition-colors hover:border-[#d2a464]/40 hover:text-[#f2efe9]">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
              {t('footer.twitter')}
            </a>
            <a href="mailto:daniel@uncertain.systems" className="inline-flex items-center gap-2 rounded-[2px] border border-[#f2efe9]/10 bg-[#161513] px-3.5 py-1.5 text-xs font-medium text-[#a8a298] transition-colors hover:border-[#d2a464]/40 hover:text-[#f2efe9]">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="16" x="2" y="4" rx="2"/>
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
              </svg>
              {t('footer.email')}
            </a>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-[#7a756d]">
              &copy; {currentYear} {t('footer.copyright')}
            </p>
            <p className="mt-1 text-[11px] tracking-[0.14em] uppercase text-[#5e5a53]">
              {t('footer.tagline')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}