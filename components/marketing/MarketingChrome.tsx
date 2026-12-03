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
      className="arch-page relative flex min-h-screen flex-col selection:bg-[#1b4fd8]/15 selection:text-[#111317] [&_section[id]]:scroll-mt-24"
    >
      <ScrollToHash />
      <LandingNav />
      <div className="arch-datum-grid relative flex-1">{children}</div>
      <Footer variant="light" />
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
          <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#1b4fd8]">
            {index}
          </span>
        ) : null}
        {index ? <span className="h-[1px] w-4 bg-[#111317]/25" aria-hidden /> : null}
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6c717c]">
          {eyebrow}
        </span>
      </div>
      <h2
        id={id}
        className="max-w-3xl text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-[#111317] sm:text-4xl"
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
  plateNumber: string;
  label: string;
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
  return (
    <figure className={`arch-plate flex flex-col overflow-clip ${className}`.trim()}>
      <div className="flex items-center justify-between gap-3 border-b border-[#111317]/14 bg-[#faf9f6] px-4 py-2.5">
        <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#111317]">
          <span className="h-1.5 w-1.5 bg-[#1b4fd8]" aria-hidden />
          {plateNumber}
        </span>
        <span className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-[#6c717c]">
          {label}
        </span>
      </div>
      <div
        className={`relative w-full overflow-clip ${aspectClass} ${
          darkMat ? "bg-[#07111f]" : "bg-[#ece9e1]"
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
        <figcaption className="border-t border-[#111317]/14 bg-[#faf9f6] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6c717c]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
