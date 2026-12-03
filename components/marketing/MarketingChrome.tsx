import type { ReactNode } from "react";
import Image from "next/image";
import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import { ScrollToHash } from "@/components/science/ScrollToHash";

export function MarketingPageShell({
  children,
  image: _image,
}: {
  children: ReactNode;
  image?: string;
}) {
  return (
    <main
      data-arch-shell=""
      className="arch-page relative flex min-h-screen flex-col selection:bg-[var(--arch-accent)]/25 selection:text-[var(--arch-ink)] [&_section[id]]:scroll-mt-24"
    >
      <ScrollToHash />
      <LandingNav />
      <div className="arch-datum-grid relative flex-1">{children}</div>
      <Footer variant="arch" />
    </main>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  id,
  index,
  mark: _mark = true,
}: {
  eyebrow: string;
  title: string;
  id?: string;
  index?: string;
  mark?: boolean;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2.5">
        {index ? (
          <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#7fa6d6]">
            {index}
          </span>
        ) : null}
        {index ? <span className="h-[1px] w-4 bg-[#e8eaee]/30" aria-hidden /> : null}
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7a838f]">
          {eyebrow}
        </span>
      </div>
      <h2
        id={id}
        className="max-w-3xl text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-[#e8eaee] sm:text-4xl"
      >
        {title}
      </h2>
    </div>
  );
}

export function ArchitecturalPlate({
  plateNumber,
  label,
  src,
  alt,
  caption,
  aspectClass = "aspect-[16/10]",
  fit = "cover",
  darkMat = false,
  priority = false,
  unoptimized = false,
  className = "",
  sizes = "(max-width: 1024px) 100vw, 50vw",
}: {
  plateNumber?: string;
  label?: string;
  src: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  fit?: "cover" | "contain";
  darkMat?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  className?: string;
  sizes?: string;
}) {
  const showHeader = Boolean(plateNumber || label);
  const isDiagram = fit === "contain";
  return (
    <figure className={`arch-plate flex flex-col overflow-clip ${className}`.trim()}>
      {showHeader ? (
        <div className="flex items-center justify-between gap-3 border-b border-[#e8eaee]/10 bg-[#12151b] px-4 py-2.5">
          {plateNumber ? (
            <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#e8eaee]">
              <span className="h-1.5 w-1.5 bg-[#7fa6d6]" aria-hidden />
              {plateNumber}
            </span>
          ) : null}
          {label ? (
            <span className="inline-flex min-w-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7a838f]">
              {!plateNumber ? <span className="h-1.5 w-1.5 shrink-0 bg-[#7fa6d6]" aria-hidden /> : null}
              <span className="truncate">{label}</span>
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        className={`${isDiagram ? "" : "arch-media-wash "}relative w-full shrink-0 overflow-clip ${aspectClass} ${
          darkMat || isDiagram ? "bg-[var(--arch-bg)]" : "bg-[var(--arch-inset)]"
        }`}
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          unoptimized={unoptimized || isDiagram}
          className={isDiagram ? "object-contain object-center" : "object-cover object-center"}
          sizes={sizes}
        />
      </div>
      {caption ? (
        <figcaption className="border-t border-[#e8eaee]/10 bg-[#12151b] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7a838f]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
