import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ThesisDeepLink } from "@/lib/science/hub";

export function ThesisDirectory({
  links,
  marker,
  columns = "sm:grid-cols-2 lg:grid-cols-3",
  tone = "panel",
}: {
  links: readonly ThesisDeepLink[];
  marker: string;
  columns?: string;
  tone?: "panel" | "index";
}) {
  return (
    <nav
      data-thesis-directory={marker}
      aria-label="Thesis"
      className={`grid ${tone === "index" ? "gap-0 border-t border-[#bad2f5]/14" : "gap-3"} ${columns}`}
    >
      {links.map((link, idx) => {
        const inner = (
          <>
            <span className="flex items-start gap-3">
              <span className="mt-0.5 font-mono text-[10px] font-medium tracking-[0.12em] text-[#5eb1ff]">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span>
                <span className="block text-sm font-medium text-[#eef2f8] transition group-hover:text-[#5eb1ff] sm:text-[15px]">
                  {link.label}
                </span>
                <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#7e91ac]">
                  {link.hint}
                </span>
              </span>
            </span>
            <ArrowRight
              size={14}
              className="mt-1 shrink-0 text-[#7e91ac] transition group-hover:translate-x-0.5 group-hover:text-[#5eb1ff]"
              aria-hidden
            />
          </>
        );
        const className =
          tone === "index"
            ? "group flex items-start justify-between gap-3 border-b border-[#bad2f5]/14 py-3 transition hover:border-[#5eb1ff]/50"
            : "arch-plate group flex items-start justify-between gap-3 p-4 transition hover:border-[#5eb1ff]/60 sm:p-5";
        // Same-page hashes: native anchors jump. Next Link often no-ops.
        if (link.href.startsWith("#")) {
          return (
            <a key={`${link.href}-${link.label}`} href={link.href} className={className}>
              {inner}
            </a>
          );
        }
        // External event sites must leave the Uncertain Systems frame.
        if (link.href.startsWith("http://") || link.href.startsWith("https://")) {
          return (
            <a
              key={`${link.href}-${link.label}`}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className={className}
            >
              {inner}
            </a>
          );
        }
        return (
          <Link key={`${link.href}-${link.label}`} href={link.href} className={className}>
            {inner}
          </Link>
        );
      })}
    </nav>
  );
}
