import { Footer } from "@/components/Footer";
import { LandingNav } from "@/components/LandingNav";
import {
  LandingCoreSection,
  LandingHeroEditorial,
  LandingOutcomesSection,
  LandingProofSection,
  LandingWash,
} from "@/components/marketing/landing-heroes";

export default function B2BLandingPage() {
  return (
    <main className="relative min-h-screen bg-[#111110] text-[#e8e4dc] selection:bg-[#d2a464]/30 selection:text-[#f2efe9]">
      <LandingWash />
      <LandingNav />
      <LandingHeroEditorial />
      <LandingCoreSection />
      <LandingOutcomesSection />
      <LandingProofSection />
      <div className="relative z-10">
        <Footer />
      </div>
    </main>
  );
}
