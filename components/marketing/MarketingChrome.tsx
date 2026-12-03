import Image from "next/image";
import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import { ScrollToHash } from "@/components/science/ScrollToHash";

export function MarketingPageShell({
  children,
}: {
  children: React.ReactNode;
  image?: string;
}) {
  return (
    <main
      data-classical-shell=""
      className="classical-surface relative flex min-h-screen flex-col selection:bg-[#8C4F32]/15 selection:text-[#181715] [&_section[id]]:scroll-mt-24"
    >
      <ScrollToHash />
      <LandingNav />
      <div className="flex-1">{children}</div>
      <Footer />
    </main>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  id,
  mark: _mark = true,
}: {
  eyebrow: string;
  title: string;
  id?: string;
  mark?: boolean;
}) {
  return (
    <div>
      <p className="font-mono-editorial mb-3 text-[11px] uppercase tracking-[0.22em] text-[#8C4F32]">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="font-display max-w-3xl text-3xl font-normal leading-[1.1] tracking-[-0.015em] text-[#181715] sm:text-4xl lg:text-[2.75rem]"
      >
        {title}
      </h2>
    </div>
  );
}

/** Calm architectural plate anchoring a page or section in the Greco-futuristic aesthetic. */
export function ClassicalAnchorPlate({
  src,
  alt,
  plateNumber,
  caption,
  aspectClass = "aspect-[16/7] sm:aspect-[21/9]",
  priority = false,
}: {
  src: string;
  alt: string;
  plateNumber?: string;
  caption?: string;
  aspectClass?: string;
  priority?: boolean;
}) {
  return (
    <figure className="w-full">
      <div className={`relative w-full overflow-clip bg-[#EFEAE0] ${aspectClass}`}>
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          priority={priority}
          sizes="(max-width: 1280px) 100vw, 82rem"
          className="object-cover object-center"
        />
      </div>
      {plateNumber || caption ? (
        <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-[#181715]/10 pt-2.5">
          {plateNumber ? (
            <span className="font-mono-editorial text-[10px] uppercase tracking-[0.22em] text-[#8C4F32]">
              {plateNumber}
            </span>
          ) : null}
          {caption ? (
            <span className="text-xs tracking-[0.01em] text-[#787166]">{caption}</span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
