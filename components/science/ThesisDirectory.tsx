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
      className={`grid ${
        tone === "index" ? "gap-0 border-t border-[#181715]/12" : "gap-6"
      } ${columns}`}
    >
      {links.map((link) => {
        const inner = (
          <>
            <span>
              <span className="font-mono-editorial block text-[10px] uppercase tracking-[0.18em] text-[#787166]">
                {link.hint}
              </span>
              <span className="mt-1 block text-[15px] font-medium text-[#181715] transition-colors group-hover:text-[#8C4F32]">
                {link.label}
              </span>
            </span>
            <ArrowRight
              size={14}
              className="mt-1 shrink-0 text-[#787166] transition group-hover:translate-x-0.5 group-hover:text-[#8C4F32]"
              aria-hidden
            />
          </>
        );
        const className =
          tone === "index"
            ? "group flex items-start justify-between gap-4 border-b border-[#181715]/12 py-3.5 transition hover:border-[#8C4F32]/50"
            : "group flex items-start justify-between gap-4 border-t border-[#181715]/15 pt-4 transition hover:border-[#8C4F32]";
        // Same-page hashes: native anchors jump. Next Link often no-ops.
        if (link.href.startsWith("#")) {
          return (
            <a key={`${link.href}-${link.label}`} href={link.href} className={className}>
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
