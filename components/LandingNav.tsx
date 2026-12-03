"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  COMMUNITY_LINKS,
  COMMUNITY_NAV_LABEL,
  EMBED_US_NAV_LABEL,
  MAIN_NAV_PRODUCT_LINKS,
  PLATFORM_NAV_LABEL,
  PRICING_NAV_LINKS,
  TOP_LINKS,
  USE_CASES_NAV_LINK,
} from "@/lib/marketing/nav";
import { EMBED_US_PATH } from "@/lib/marketing/paths";

type LandingNavProps = {
  overlay?: boolean;
};

function communityAnchorProps(href: string) {
  if (href.startsWith("http")) {
    return { target: "_blank" as const, rel: "noopener noreferrer" };
  }
  return {};
}

const PROTOCOL_NAV_HREF = MAIN_NAV_PRODUCT_LINKS[0].href;
const PROTOCOL_NAV_BUTTON_CLASS =
  "inline-flex items-center border border-[#eef2f8] bg-[#eef2f8] px-3.5 py-2 text-sm font-medium text-[#070d18] transition hover:border-[#5eb1ff] hover:bg-[#5eb1ff] hover:text-[#041124]";
const EMBED_NAV_BUTTON_CLASS =
  "inline-flex items-center border border-[#bad2f5]/26 bg-[#0b1424] px-3.5 py-2 text-sm font-medium text-[#eef2f8] transition hover:border-[#5eb1ff] hover:text-[#5eb1ff]";

export function LandingNav({ overlay = false }: LandingNavProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [mobileCommunityOpen, setMobileCommunityOpen] = useState(false);
  const communityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!communityOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!communityRef.current?.contains(target)) {
        setCommunityOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCommunityOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [communityOpen]);

  const navLinkClass = (href: string) => {
    const active = pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));
    return `relative py-1 text-sm font-medium transition ${
      active
        ? "text-[#eef2f8] after:absolute after:inset-x-0 after:-bottom-[1.35rem] after:h-[2px] after:bg-[#5eb1ff]"
        : "text-[#a9b7cc] hover:text-[#eef2f8]"
    }`;
  };

  return (
    <header
      className={`z-40 border-b border-[#bad2f5]/14 bg-[#070d18]/92 px-4 py-3.5 backdrop-blur-md sm:px-6 xl:px-8 ${
        overlay ? "absolute inset-x-0 top-0" : "sticky top-0"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[96rem] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 transition hover:opacity-85">
          <BrandLogo
            size={26}
            nameClassName="arch-display text-sm font-semibold tracking-[-0.02em] text-[#eef2f8] sm:text-[15px]"
          />
          <span className="hidden border-l border-[#bad2f5]/18 pl-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#7e91ac] xl:inline-block">
            EU · PROTOCOLS
          </span>
        </Link>

        <nav
          className="hidden items-center gap-6 md:flex"
          aria-label="Main navigation"
        >
          <div data-nav-products>
            <Link href={PROTOCOL_NAV_HREF} className={PROTOCOL_NAV_BUTTON_CLASS}>
              {PLATFORM_NAV_LABEL}
            </Link>
          </div>

          <Link href={USE_CASES_NAV_LINK.href} className={navLinkClass(USE_CASES_NAV_LINK.href)}>
            {USE_CASES_NAV_LINK.label}
          </Link>

          {PRICING_NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={navLinkClass(link.href)}>
              {link.label}
            </Link>
          ))}

          {TOP_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={navLinkClass(link.href)}>
              {link.label}
            </Link>
          ))}

          <div className="relative" ref={communityRef}>
            <button
              type="button"
              className="inline-flex items-center gap-1 py-1 text-sm font-medium text-[#a9b7cc] transition hover:text-[#eef2f8]"
              aria-expanded={communityOpen}
              aria-haspopup="menu"
              aria-controls="community-menu"
              onClick={() => {
                setCommunityOpen((open) => !open);
              }}
            >
              {COMMUNITY_NAV_LABEL}
              <ChevronDown
                size={14}
                className={`transition-transform ${communityOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            {communityOpen && (
              <div
                id="community-menu"
                role="menu"
                aria-label={COMMUNITY_NAV_LABEL}
                className="absolute left-0 top-full z-50 mt-3 min-w-[13.5rem] border border-[#bad2f5]/20 bg-[#0b1424] py-1 shadow-[0_14px_34px_rgba(2,6,14,0.55)]"
              >
                {COMMUNITY_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    role="menuitem"
                    className="block px-3.5 py-2.5 text-sm text-[#a9b7cc] transition hover:bg-[#101c30] hover:text-[#eef2f8]"
                    onClick={() => setCommunityOpen(false)}
                    {...communityAnchorProps(link.href)}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="hidden items-center gap-3 md:flex" data-nav-embed>
          <Link href={EMBED_US_PATH} className={EMBED_NAV_BUTTON_CLASS}>
            {EMBED_US_NAV_LABEL}
          </Link>
        </div>

        <button
          type="button"
          className="border border-[#bad2f5]/24 bg-[#0b1424] p-2 text-[#eef2f8] transition hover:border-[#5eb1ff] md:hidden"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          className="mx-auto mt-3.5 w-full max-w-[96rem] border-t border-[#bad2f5]/14 pt-4 md:hidden"
          aria-label="Mobile navigation"
        >
          <ul className="space-y-1 text-sm">
            <li className="pb-2">
              <div data-nav-products>
                <Link
                  href={PROTOCOL_NAV_HREF}
                  className={`${PROTOCOL_NAV_BUTTON_CLASS} w-full justify-between`}
                  onClick={() => setMobileOpen(false)}
                >
                  {PLATFORM_NAV_LABEL}
                </Link>
              </div>
            </li>
            <li>
              <Link
                href={USE_CASES_NAV_LINK.href}
                className="block border-b border-[#bad2f5]/10 px-1 py-2.5 font-medium text-[#eef2f8]"
                onClick={() => setMobileOpen(false)}
              >
                {USE_CASES_NAV_LINK.label}
              </Link>
            </li>
            {PRICING_NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block border-b border-[#bad2f5]/10 px-1 py-2.5 font-medium text-[#eef2f8]"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            {TOP_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block border-b border-[#bad2f5]/10 px-1 py-2.5 font-medium text-[#eef2f8]"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="flex w-full items-center justify-between border-b border-[#bad2f5]/10 px-1 py-2.5 text-left font-medium text-[#eef2f8]"
                aria-expanded={mobileCommunityOpen}
                onClick={() => setMobileCommunityOpen((open) => !open)}
              >
                {COMMUNITY_NAV_LABEL}
                <ChevronDown
                  size={14}
                  className={`transition-transform ${mobileCommunityOpen ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              {mobileCommunityOpen && (
                <ul className="mb-1 ml-2 space-y-0.5 border-l border-[#bad2f5]/14 pl-3">
                  {COMMUNITY_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="block py-2 text-[#a9b7cc]"
                        onClick={() => setMobileOpen(false)}
                        {...communityAnchorProps(link.href)}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            <li className="pt-3">
              <div data-nav-embed>
                <Link
                  href={EMBED_US_PATH}
                  className={`${EMBED_NAV_BUTTON_CLASS} w-full justify-center`}
                  onClick={() => setMobileOpen(false)}
                >
                  {EMBED_US_NAV_LABEL}
                </Link>
              </div>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
