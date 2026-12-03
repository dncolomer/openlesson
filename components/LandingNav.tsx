"use client";

import Link from "next/link";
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
  "inline-flex items-center bg-[#181715] px-4 py-2 text-[13px] font-medium tracking-[0.01em] text-[#F7F4EE] transition hover:bg-[#312E29]";
const EMBED_NAV_BUTTON_CLASS =
  "inline-flex items-center border border-[#181715]/25 bg-transparent px-4 py-2 text-[13px] font-medium tracking-[0.01em] text-[#181715] transition hover:border-[#8C4F32] hover:text-[#8C4F32]";

export function LandingNav({ overlay = false }: LandingNavProps) {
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

  return (
    <header
      className={`z-40 px-5 py-4 backdrop-blur-md transition-colors sm:px-6 xl:px-8 ${
        overlay
          ? "absolute inset-x-0 top-0 border-b border-[#181715]/10 bg-[#F7F4EE]/85"
          : "sticky top-0 border-b border-[#181715]/10 bg-[#F7F4EE]/92"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[82rem] items-center justify-between gap-4">
        <Link href="/" className="transition hover:opacity-80">
          <BrandLogo
            size={24}
            nameClassName="font-display text-xl font-medium tracking-[-0.01em] text-[#181715]"
          />
        </Link>

        <nav
          className="hidden items-center gap-7 text-[14px] text-[#4A4640] md:flex"
          aria-label="Main navigation"
        >
          <div data-nav-products>
            <Link href={PROTOCOL_NAV_HREF} className={PROTOCOL_NAV_BUTTON_CLASS}>
              {PLATFORM_NAV_LABEL}
            </Link>
          </div>

          <Link
            href={USE_CASES_NAV_LINK.href}
            className="transition hover:text-[#181715]"
          >
            {USE_CASES_NAV_LINK.label}
          </Link>

          {PRICING_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-[#181715]"
            >
              {link.label}
            </Link>
          ))}

          {TOP_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-[#181715]"
            >
              {link.label}
            </Link>
          ))}

          <div className="relative" ref={communityRef}>
            <button
              type="button"
              className="inline-flex items-center gap-1 transition hover:text-[#181715]"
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
                className="absolute left-0 top-full z-50 mt-3 min-w-[13rem] border border-[#181715]/12 bg-[#FAF8F4] py-1.5 shadow-[0_12px_32px_rgba(24,23,21,0.08)]"
              >
                {COMMUNITY_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    role="menuitem"
                    className="block px-4 py-2 text-sm text-[#4A4640] transition hover:bg-[#EFEAE0]/70 hover:text-[#181715]"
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
          className="border border-[#181715]/15 p-2 text-[#4A4640] transition hover:border-[#181715]/40 hover:text-[#181715] md:hidden"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          className="mx-auto mt-4 w-full max-w-[82rem] border-t border-[#181715]/10 pt-4 md:hidden"
          aria-label="Mobile navigation"
        >
          <ul className="space-y-1.5 text-[15px]">
            <li>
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
                className="block px-1 py-2 text-[#4A4640] transition hover:text-[#181715]"
                onClick={() => setMobileOpen(false)}
              >
                {USE_CASES_NAV_LINK.label}
              </Link>
            </li>
            {PRICING_NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block px-1 py-2 text-[#4A4640] transition hover:text-[#181715]"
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
                  className="block px-1 py-2 text-[#4A4640] transition hover:text-[#181715]"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="flex w-full items-center justify-between px-1 py-2 text-left text-[#4A4640] transition hover:text-[#181715]"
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
                <ul className="mb-1 ml-2 space-y-0.5 border-l border-[#181715]/15 pl-3">
                  {COMMUNITY_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="block py-2 text-sm text-[#787166] transition hover:text-[#181715]"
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
            <li className="pt-2">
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
