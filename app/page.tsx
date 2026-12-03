import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import {
  LandingCoreSection,
  LandingHeroEditorial,
  LandingOutcomesSection,
  LandingProofSection,
} from "@/components/marketing/landing-heroes";

export default function B2BLandingPage() {
  return (
    <MarketingPageShell>
      <LandingHeroEditorial />
      <LandingCoreSection />
      <LandingOutcomesSection />
      <LandingProofSection />
    </MarketingPageShell>
  );
}
