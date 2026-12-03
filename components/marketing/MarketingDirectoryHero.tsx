import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ClassicalAnchorPlate } from "@/components/marketing/MarketingChrome";
import { ThesisDirectory } from "@/components/science/ThesisDirectory";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import type { ThesisDeepLink } from "@/lib/science/hub";

export const MARKETING_HERO_PRIMARY_CTA_CLASS =
  "inline-flex min-h-11 items-center justify-center bg-[#181715] px-6 py-3 text-sm font-medium tracking-[0.01em] text-[#F7F4EE] transition hover:bg-[#312E29]";

export const MARKETING_HERO_SECONDARY_CTA_CLASS =
  "inline-flex min-h-11 items-center justify-center border border-[#181715]/25 bg-transparent px-6 py-3 text-sm font-medium tracking-[0.01em] text-[#181715] transition hover:border-[#8C4F32] hover:text-[#8C4F32]";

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
  anchorImage,
  anchorAlt,
  anchorPlate,
  anchorCaption,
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
  anchorImage?: string;
  anchorAlt?: string;
  anchorPlate?: string;
  anchorCaption?: string;
} & Omit<ComponentPropsWithoutRef<"section">, "children" | "title">) {
  return (
    <section
      className={`${MARKETING_SHELL} pb-12 pt-12 sm:pb-16 sm:pt-16 lg:pb-20 lg:pt-20`}
      data-marketing-directory-hero
      {...sectionProps}
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="flex flex-col lg:col-span-7">
          {eyebrows.length > 0 ? (
            <div className="mb-5 flex flex-wrap items-center gap-3">
              {eyebrows.map((eyebrow, idx) => (
                <span
                  key={eyebrow}
                  className={`font-mono-editorial text-[11px] uppercase tracking-[0.22em] ${
                    idx === 0 ? "text-[#8C4F32]" : "text-[#787166]"
                  }`}
                >
                  {idx > 0 ? `· ${eyebrow}` : eyebrow}
                </span>
              ))}
            </div>
          ) : null}
          <h1 className="font-display text-4xl font-normal leading-[1.06] tracking-[-0.02em] text-[#181715] sm:text-5xl lg:text-[3.75rem]">
            {title}
          </h1>
          {children ? (
            <div className="mt-6 max-w-2xl space-y-4 text-[16px] leading-[1.7] text-[#4A4640] sm:text-[17px]">
              {children}
            </div>
          ) : null}
          {actions ? (
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">{actions}</div>
          ) : null}
        </div>

        <div
          className="border-t border-[#181715]/12 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-1"
          {...(directoryHeadingId ? { "aria-labelledby": directoryHeadingId } : {})}
        >
          {directoryEyebrow ? (
            <p className="font-mono-editorial text-[11px] uppercase tracking-[0.22em] text-[#787166]">
              {directoryEyebrow}
            </p>
          ) : null}
          {directoryTitle ? (
            <h2
              id={directoryHeadingId}
              className={`font-display text-2xl font-normal tracking-[-0.01em] text-[#181715] ${
                directoryEyebrow ? "mt-2" : ""
              }`}
            >
              {directoryTitle}
            </h2>
          ) : null}
          {directoryLead ? (
            <p className="mt-2 text-sm leading-relaxed text-[#787166]">{directoryLead}</p>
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

      {anchorImage ? (
        <div className="mt-12 sm:mt-16">
          <ClassicalAnchorPlate
            src={anchorImage}
            alt={anchorAlt ?? ""}
            plateNumber={anchorPlate}
            caption={anchorCaption}
            priority
          />
        </div>
      ) : null}
    </section>
  );
}
