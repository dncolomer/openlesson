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
      className="arch-page relative flex min-h-screen flex-col selection:bg-[#5eb1ff]/25 selection:text-[#eef2f8] [&_section[id]]:scroll-mt-24"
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
          <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#5eb1ff]">
            {index}
          </span>
        ) : null}
        {index ? <span className="h-[1px] w-4 bg-[#bad2f5]/30" aria-hidden /> : null}
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7e91ac]">
          {eyebrow}
        </span>
      </div>
      <h2
        id={id}
        className="max-w-3xl text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-[#eef2f8] sm:text-4xl"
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
  return (
    <figure className={`arch-plate flex flex-col overflow-clip ${className}`.trim()}>
      {showHeader ? (
        <div className="flex items-center justify-between gap-3 border-b border-[#bad2f5]/14 bg-[#0b1424] px-4 py-2.5">
          {plateNumber ? (
            <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#eef2f8]">
              <span className="h-1.5 w-1.5 bg-[#5eb1ff]" aria-hidden />
              {plateNumber}
            </span>
          ) : null}
          {label ? (
            <span className="inline-flex min-w-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7e91ac]">
              {!plateNumber ? <span className="h-1.5 w-1.5 shrink-0 bg-[#5eb1ff]" aria-hidden /> : null}
              <span className="truncate">{label}</span>
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        className={`relative w-full overflow-clip ${aspectClass} ${
          darkMat ? "bg-[#041124]" : "bg-[#0e192b]"
        }`}
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          unoptimized={unoptimized}
          className={fit === "contain" ? "object-contain p-2 sm:p-4" : "object-cover object-center"}
          sizes={sizes}
        />
      </div>
      {caption ? (
        <figcaption className="border-t border-[#bad2f5]/14 bg-[#0b1424] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7e91ac]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
