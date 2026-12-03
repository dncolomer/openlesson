import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import { ScrollToHash } from "@/components/science/ScrollToHash";
import { PublicConsoleWash, PublicPageField } from "@/components/ui/console-frame";

export function MarketingPageShell({
  children,
  image,
}: {
  children: React.ReactNode;
  image?: string;
}) {
  return (
    <main className="relative min-h-screen bg-[#111110] text-[#e8e4dc] selection:bg-[#d2a464]/30 selection:text-[#f2efe9] [&_section[id]]:scroll-mt-28">
      <ScrollToHash />
      <PublicPageField image={image} />
      <PublicConsoleWash />
      <LandingNav />
      {children}
      <div className="relative z-10">
        <Footer />
      </div>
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
      <p className="nocturne-kicker mb-3.5">{eyebrow}</p>
      <h2
        id={id}
        className="max-w-3xl text-3xl font-normal leading-[1.12] tracking-[-0.025em] text-[#f2efe9] sm:text-4xl lg:text-[2.65rem]"
      >
        {title}
      </h2>
    </div>
  );
}
