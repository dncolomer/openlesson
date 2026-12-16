import { RegionSimulationSetup } from "@/components/product-flow/region-simulation-setup";

export default function CreateRegionPage() {
  return (
    <RegionSimulationSetup
      apiPath="/api/lti/region-simulation"
      detailsBasePath="/regions"
    />
  );
}
