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
      className={`grid ${tone === "index" ? "gap-0 border-t border-[#f2efe9]/[0.07]" : "gap-4"} ${columns}`}
    >
      {links.map((link) => {
        const inner = (
          <>
            <span>
              <span className="block text-[11px] tracking-[0.12em] uppercase text-[#7a756d]">
                {link.hint}
              </span>
              <span className="mt-1 block text-sm font-medium text-[#e4dfd6] transition group-hover:text-[#f2efe9] sm:text-[15px]">
                {link.label}
              </span>
            </span>
            <ArrowRight
              size={14}
              className="mt-1 shrink-0 text-[#7a756d] transition duration-200 group-hover:translate-x-0.5 group-hover:text-[#d2a464]"
              aria-hidden
            />
          </>
        );
        const className =
          tone === "index"
            ? "group flex items-start justify-between gap-3 border-b border-[#f2efe9]/[0.07] py-3.5 transition hover:border-[#d2a464]/35"
            : "nocturne-surface nocturne-surface-hover group flex items-start justify-between gap-3 p-5 sm:p-6";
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
