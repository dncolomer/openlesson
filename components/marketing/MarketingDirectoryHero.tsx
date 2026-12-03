import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ArchitecturalPlate } from "@/components/marketing/MarketingChrome";
import { ThesisDirectory } from "@/components/science/ThesisDirectory";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import type { ThesisDeepLink } from "@/lib/science/hub";

export const MARKETING_HERO_PRIMARY_CTA_CLASS = "arch-btn-primary";

export const MARKETING_HERO_SECONDARY_CTA_CLASS = "arch-btn-secondary";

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
  plate,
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
  plate?: {
    plateNumber?: string;
    label?: string;
    src: string;
    alt: string;
  };
} & Omit<ComponentPropsWithoutRef<"section">, "children" | "title">) {
  return (
    <section
      className={`${MARKETING_SHELL} pt-8 pb-6 sm:pt-10 sm:pb-8`}
      data-marketing-directory-hero
      {...sectionProps}
    >
      <div className="arch-plate overflow-hidden">
        <div className="grid lg:grid-cols-12">
          <div className="flex min-w-0 flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div>
              {eyebrows.length > 0 ? (
                <div className="mb-5 flex flex-wrap items-center gap-2.5">
                  {eyebrows.map((eyebrow, idx) => (
                    <span
                      key={eyebrow}
                      className={`inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] ${
                        idx === 0
                          ? "border-[#7fa6d6]/35 bg-[#7fa6d6]/[0.1] text-[#7fa6d6]"
                          : "border-[#e8eaee]/18 bg-[#16191f] text-[#9aa3b0]"
                      }`}
                    >
                      {eyebrow}
                    </span>
                  ))}
                </div>
              ) : null}
              <h1 className="text-[2rem] font-medium leading-[1.05] tracking-[-0.035em] text-[#e8eaee] sm:text-5xl lg:text-[3.25rem]">
                {title}
              </h1>
              {children ? (
                <div className="mt-5 max-w-2xl space-y-3.5 text-[15px] leading-[1.68] text-[#9aa3b0] sm:text-base">
                  {children}
                </div>
              ) : null}
            </div>
            {actions ? (
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {actions}
              </div>
            ) : null}
          </div>

          <div
            className="flex min-w-0 flex-col border-t border-[#e8eaee]/10 bg-[#0a0c10]/70 lg:col-span-5 lg:border-t-0 lg:border-l"
            {...(directoryHeadingId ? { "aria-labelledby": directoryHeadingId } : {})}
          >
            {plate ? (
              <div className="min-w-0 border-b border-[#e8eaee]/10">
                <ArchitecturalPlate
                  plateNumber={plate.plateNumber}
                  label={plate.label}
                  src={plate.src}
                  alt={plate.alt}
                  aspectClass="aspect-[16/9]"
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="border-0"
                />
              </div>
            ) : null}

            <div className="flex-1 p-6 sm:p-7">
              {directoryEyebrow ? (
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7fa6d6]">
                  {directoryEyebrow}
                </p>
              ) : null}
              {directoryTitle ? (
                <h2
                  id={directoryHeadingId}
                  className={`text-lg font-medium tracking-[-0.02em] text-[#e8eaee] ${
                    directoryEyebrow ? "mt-1.5" : ""
                  }`}
                >
                  {directoryTitle}
                </h2>
              ) : null}
              {directoryLead ? (
                <p className="mt-1.5 text-sm leading-relaxed text-[#9aa3b0]">{directoryLead}</p>
              ) : null}
              <div className={directoryEyebrow || directoryTitle || directoryLead ? "mt-4" : ""}>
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
      </div>
    </section>
  );
}
