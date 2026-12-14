import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ORG_CUSTOM_AESTHETIC_PACKAGE_ID,
  PROTOCOL_SETTING_AESTHETIC_PACKAGE_ID,
  resolveFlowAestheticPackages,
  type AestheticPackage,
} from "@/lib/aesthetics";

const ROOT = join(process.cwd());
const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8");

const ASML_STILL =
  "https://cdn.example/org-aesthetics/proven/asml.png";
const UAB_STILL = "https://portal.uab.pt/wp-content/uploads/2017/10/IG_PalacioCeia.jpg";
const UAB_EXTRA = "https://portal.uab.pt/wp-content/uploads/2017/10/IG_FachadaPalacioCeia.jpg";

const systemPackages: AestheticPackage[] = [
  {
    id: "galactic-stoneworks",
    name: "Galactic Stoneworks",
    images: ["/aesthetics/galactic-stoneworks/a.jpeg"],
    previewImage: "/aesthetics/galactic-stoneworks/a.jpeg",
  },
];

describe("resolveFlowAestheticPackages", () => {
  it("locks the pre-start look to the protocol still and never includes another org's customs", () => {
    const resolved = resolveFlowAestheticPackages({
      protocolStill: UAB_STILL,
      orgCustomUrls: [UAB_STILL, UAB_EXTRA],
      systemPackages,
    });
    expect(resolved.source).toBe("protocol-setting");
    expect(resolved.locked).toBe(true);
    expect(resolved.packages).toHaveLength(1);
    expect(resolved.packages[0]?.id).toBe(PROTOCOL_SETTING_AESTHETIC_PACKAGE_ID);
    expect(resolved.packages[0]?.previewImage).toBe(UAB_STILL);
    expect(resolved.packages[0]?.images[0]).toBe(UAB_STILL);
    const images = resolved.packages.flatMap((pkg) => pkg.images);
    expect(images).toEqual([UAB_STILL, UAB_EXTRA]);
    expect(images).not.toContain(ASML_STILL);
    expect(images.some((url) => url.startsWith("/aesthetics/"))).toBe(false);
  });

  it("uses only the flow org's custom stills when the protocol setting has no still", () => {
    const resolved = resolveFlowAestheticPackages({
      protocolStill: null,
      orgCustomUrls: [UAB_EXTRA],
      systemPackages,
    });
    expect(resolved.source).toBe("org-custom");
    expect(resolved.locked).toBe(false);
    expect(resolved.packages[0]?.id).toBe(ORG_CUSTOM_AESTHETIC_PACKAGE_ID);
    expect(resolved.packages.flatMap((pkg) => pkg.images)).toEqual([UAB_EXTRA]);
    expect(resolved.packages.flatMap((pkg) => pkg.images)).not.toContain(ASML_STILL);
  });

  it("falls back to system packs when the flow has no still and no org customs", () => {
    const resolved = resolveFlowAestheticPackages({
      protocolStill: "",
      orgCustomUrls: [],
      systemPackages,
    });
    expect(resolved.source).toBe("system");
    expect(resolved.locked).toBe(false);
    expect(resolved.packages).toEqual(systemPackages);
    expect(resolved.packages.flatMap((pkg) => pkg.images)).not.toContain(ASML_STILL);
  });

  it("does not accept viewer-org customs as an input, so they cannot leak onto another org's flow", () => {
    expect(resolveFlowAestheticPackages.length).toBe(1);
    const params =
      resolveFlowAestheticPackages.toString();
    expect(params).toContain("protocolStill");
    expect(params).toContain("orgCustomUrls");
    expect(params).not.toContain("viewer");
    expect(params).not.toContain("activeOrganization");
  });
});

describe("learner aesthetics stay on the flow org", () => {
  it("the aesthetics API no longer reads the signed-in viewer's active org", () => {
    const source = read("app/api/aesthetics/route.ts");
    expect(source).toContain("organization_id");
    expect(source).toContain("accepted");
    expect(source).toContain("ignored");
    expect(source).not.toContain("resolveFlowAestheticPackages");
    expect(source).not.toContain("viewerOrgAesthetics");
    expect(source).not.toContain('from "@/lib/supabase/server"');
    expect(source).not.toContain("getUser");
    expect(source).not.toContain("organization_id\")\n      .eq(\"id\", user.id");
  });

  it("verification pre-start scopes the hook to the flow's still and org URLs", () => {
    const client = read("components/VerifySessionClient.tsx");
    expect(client).toContain("scopedToFlow: true");
    expect(client).toContain("protocolStill");
    expect(client).toContain("orgCustomUrls: aestheticUrls");
    const hook = read("components/session-view/use-aesthetic-packages.ts");
    expect(hook).toContain("resolveFlowAestheticPackages");
    expect(hook).toContain("scopedToFlow");
    const runner = read("components/VerificationFlowRunner.tsx");
    expect(runner).toContain("logoUrl");
    expect(runner).toContain("OrgLogoProvider");
    expect(runner).not.toContain("protocolStill={sidebarStyle?.backgroundImage ?? null}");
    const api = read("app/api/verification-flow/public/[token]/route.ts");
    expect(api).toContain("logoUrl");
    expect(api).toContain("loadOrganizationBranding");
    expect(api).not.toContain("loadOrgAesthetics");
    expect(api).not.toContain("applyRookmereLearnerChrome");
  });
});
