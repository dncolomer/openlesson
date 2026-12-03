import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ThesisDirectory } from "@/components/science/ThesisDirectory";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import type { ThesisDeepLink } from "@/lib/science/hub";

export const MARKETING_HERO_PRIMARY_CTA_CLASS = "nocturne-btn-primary";

export const MARKETING_HERO_SECONDARY_CTA_CLASS = "nocturne-btn-secondary";

export function MarketingDirectoryHero({
  eyebrows,
  title,
  children,
  actions,
  directoryEyebrow,
  directoryTitle,
  directoryLead,
  directoryHeadingId,
  links,
  marker,
  ...sectionProps
}: {
  eyebrows: readonly string[];
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  directoryEyebrow?: string;
  directoryTitle?: string;
  directoryLead?: string;
  directoryHeadingId?: string;
  links: readonly ThesisDeepLink[];
  marker: string;
} & Omit<ComponentPropsWithoutRef<"section">, "children" | "title">) {
  return (
    <section
      className={`${MARKETING_SHELL} pt-10 pb-6 sm:pt-14 sm:pb-8 lg:pt-16`}
      data-marketing-directory-hero
      {...sectionProps}
    >
      <div className="nocturne-surface overflow-hidden">
        <div className="grid lg:grid-cols-12">
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
            {eyebrows.length > 0 ? (
              <div className="mb-5 flex flex-wrap items-center gap-3">
                {eyebrows.map((eyebrow, index) => (
                  <span
                    key={eyebrow}
                    className={index === 0 ? "nocturne-kicker" : "nocturne-kicker-muted"}
                  >
                    {index > 0 ? `· ${eyebrow}` : eyebrow}
                  </span>
                ))}
              </div>
            ) : null}
            <h1 className="text-[2rem] font-normal leading-[1.08] tracking-[-0.03em] text-[#f2efe9] sm:text-5xl lg:text-[3.35rem]">
              {title}
            </h1>
            {children ? (
              <div className="mt-6 max-w-2xl space-y-4 text-base leading-[1.7] text-[#a8a298] sm:text-[1.0625rem]">
                {children}
              </div>
            ) : null}
            {actions ? (
              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">{actions}</div>
            ) : null}
          </div>
          <div
            className="border-t border-[#f2efe9]/[0.07] bg-[#141311]/55 p-7 sm:p-10 lg:col-span-5 lg:border-t-0 lg:border-l lg:p-12"
            {...(directoryHeadingId ? { "aria-labelledby": directoryHeadingId } : {})}
          >
            {directoryEyebrow ? (
              <p className="nocturne-kicker-muted">{directoryEyebrow}</p>
            ) : null}
            {directoryTitle ? (
              <h2
                id={directoryHeadingId}
                className={`text-lg font-medium tracking-[-0.015em] text-[#f2efe9] ${
                  directoryEyebrow ? "mt-2.5" : ""
                }`}
              >
                {directoryTitle}
              </h2>
            ) : null}
            {directoryLead ? (
              <p className="mt-2 text-sm leading-relaxed text-[#8d877d]">{directoryLead}</p>
            ) : null}
            <div className={directoryEyebrow || directoryTitle || directoryLead ? "mt-5" : ""}>
              <ThesisDirectory
                links={links}
                marker={marker}
                columns="grid-cols-1"
                tone="index"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
