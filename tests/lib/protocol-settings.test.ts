import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "path";
import {
  clampProtocolSettingName,
  DEFAULT_PROTOCOL_SETTING_NAME,
  isDuplicateProtocolSettingName,
  isMissingProtocolSettingsTable,
  parseProtocolSettingId,
  presentProtocolSetting,
  protocolSettingDeleteBlocked,
  protocolSettingLocked,
  protocolSettingNamesEqual,
  PROTOCOL_SETTING_DEFAULT_LOCKED,
  PROTOCOL_SETTING_NAME_MAX,
  nextUntitledProtocolSettingName,
  sortProtocolSettings,
} from "@/lib/organization/protocol-settings";
import { emptyProtocolDraft } from "@/lib/product-flow";
import { PROTOCOL_SETTINGS_API_BASE } from "@/lib/api/agent-api-paths";
import {
  applyProtocolStylePreset,
  matchingProtocolStylePreset,
  parseProtocolStylePresetId,
  PROTOCOL_STYLE_PRESETS,
} from "@/lib/organization/protocol-style-presets";
import { EMPTY_SESSION_SIDEBAR_STYLE } from "@/lib/session-sidebar-style";
import { dashboardProtocolSettingsHref } from "@/lib/dashboard-nav";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("named protocol settings", () => {
  it("parses ids, names, and missing-table errors", () => {
    expect(parseProtocolSettingId(null)).toBeNull();
    expect(parseProtocolSettingId("")).toBeNull();
    expect(parseProtocolSettingId("default")).toBeNull();
    expect(parseProtocolSettingId("none")).toBeNull();
    expect(parseProtocolSettingId("  set-1  ")).toBe("set-1");
    expect(clampProtocolSettingName("  Brass  Hall  ")).toBe("Brass Hall");
    expect(clampProtocolSettingName("x".repeat(200)).length).toBe(PROTOCOL_SETTING_NAME_MAX);
    expect(protocolSettingNamesEqual("Default", "default")).toBe(true);
    expect(protocolSettingDeleteBlocked(1)).toBe(true);
    expect(protocolSettingDeleteBlocked(2)).toBe(false);
    expect(protocolSettingLocked({ isDefault: true })).toBe(true);
    expect(protocolSettingLocked({ isDefault: false })).toBe(false);
    expect(protocolSettingLocked(null)).toBe(false);
    expect(PROTOCOL_SETTING_DEFAULT_LOCKED).toContain("cannot be edited");
    expect(isMissingProtocolSettingsTable({ code: "42P01" })).toBe(true);
    expect(isDuplicateProtocolSettingName({ code: "23505", message: "protocol_settings_org_name_uidx" })).toBe(
      true,
    );
    const presented = presentProtocolSetting({
      id: "s1",
      organization_id: "org-1",
      name: " Night ",
      style: EMPTY_SESSION_SIDEBAR_STYLE,
      is_default: true,
    });
    expect(presented.name).toBe("Night");
    expect(presented.isDefault).toBe(true);
    expect(sortProtocolSettings([
      { ...presented, id: "b", name: "Beta", isDefault: false },
      { ...presented, id: "a", name: "Alpha", isDefault: true },
    ]).map((row) => row.id)).toEqual(["a", "b"]);
    expect(DEFAULT_PROTOCOL_SETTING_NAME).toBe("Uncertain Systems");
    const rename = read("supabase/archive/migrations-pre-20261128/20261127150000_protocol_settings_uncertain_systems.sql");
    expect(rename).toContain("Uncertain Systems");
    expect(rename).toContain("lower(ps.name) = 'default'");
    expect(emptyProtocolDraft().protocolSettingId).toBeNull();
    expect(nextUntitledProtocolSettingName([])).toBe("Untitled");
    expect(nextUntitledProtocolSettingName([{ name: "Untitled" }])).toBe("Untitled 2");
    expect(nextUntitledProtocolSettingName([{ name: "Untitled" }, { name: "Untitled 2" }])).toBe(
      "Untitled 3",
    );
    expect(dashboardProtocolSettingsHref()).toBe("/dashboard?tab=protocol_settings");
    expect(dashboardProtocolSettingsHref("set-1")).toBe(
      "/dashboard?tab=protocol_settings&setting=set-1",
    );
  });

  it("ships the protocol_settings table and protocol FK", () => {
    const sql = read("supabase/archive/migrations-pre-20261128/20261127120000_protocol_settings.sql");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.protocol_settings");
    expect(sql).toContain("protocol_settings_org_name_uidx");
    expect(sql).toContain("protocol_settings_org_default_uidx");
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS protocol_setting_id");
    expect(sql).toContain("ON DELETE SET NULL");
  });

  it("exposes Protocol API CRUD and a settings preview", () => {
    expect(existsSync(join(ROOT, "app/api/organization/protocol-settings/route.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "components/organization/protocol-settings-tab.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/organization/protocol-settings-editor.tsx"))).toBe(
      false,
    );
    expect(existsSync(join(ROOT, "app/dashboard/page.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "app/api/v3/protocol-settings/route.ts"))).toBe(true);
    expect(PROTOCOL_SETTINGS_API_BASE).toBe("/api/v3/protocol-settings");
    expect(read("app/api/v3/protocol-settings/route.ts")).toContain("requireAgentRequestOrganization");
    expect(read("app/api/v3/protocol-settings/[id]/preview/route.ts")).toContain(
      "mintProtocolSettingPreview",
    );
    expect(read("lib/organization/protocol-settings-store.ts")).toContain("protocolSettingLocked");
    const factory = read("supabase/archive/migrations-pre-20261128/20261127140000_protocol_settings_factory_default.sql");
    expect(factory).toContain("WHERE is_default");
    expect(factory).toContain('"background": "#000000"');
    expect(factory).toContain('"background": "#0a0a0a"');
    expect(factory).toContain('"stroke": "#e1e1e1"');
    expect(factory).toContain("UPDATE public.organizations");
    expect(read("components/session-view/work-canvas-dock-bar.tsx")).not.toContain(
      "data-session-topic-card-title",
    );
    const store = read("lib/organization/protocol-settings-store.ts");
    expect(store).toContain("PROTOCOL_SETTING_DEFAULT_LOCKED");
    expect(store).toContain("protocolSettingLocked");
    expect(read("lib/organization/apply-sidebar-style.ts")).toContain("body.preset");
    expect(existsSync(join(ROOT, "components/product-flow/protocol-setting-select.tsx"))).toBe(
      false,
    );
    expect(read("lib/protocols/verification-flow.ts")).toContain("protocolSettingId");
    expect(read("lib/protocols/verification-flow-repository.ts")).toContain("protocol_setting_id");
    expect(read("lib/pow-api/agent-flow-management.ts")).toContain("protocol_setting_id");
    expect(read("lib/pow-api/mcp-tools/evidence-tools.ts")).toContain("protocol_setting_id");
    expect(read("app/api/verification-flow/public/[token]/route.ts")).toContain("sidebarStyle");
    expect(read("components/VerificationFlowRunner.tsx")).toContain("SessionSidebarStyleOverride");
    expect(read("lib/use-session-sidebar-style.ts")).toContain("SessionSidebarStyleOverride");
  });

  it("applies dark, light, and high-contrast presets without touching prompt or still", () => {
    expect(parseProtocolStylePresetId("light")).toBe("light");
    expect(parseProtocolStylePresetId("nope")).toBeNull();
    expect(matchingProtocolStylePreset(EMPTY_SESSION_SIDEBAR_STYLE)).toBe("dark");

    const current = {
      ...EMPTY_SESSION_SIDEBAR_STYLE,
      prompt: "brass on ink",
      backgroundImage: "https://cdn.example/brand.jpg",
      canvas: { ...EMPTY_SESSION_SIDEBAR_STYLE.canvas, zenMode: false, gridMode: false },
    };
    const light = applyProtocolStylePreset(current, "light");
    expect(light.prompt).toBe("brass on ink");
    expect(light.backgroundImage).toBe("https://cdn.example/brand.jpg");
    expect(light.canvas.zenMode).toBe(false);
    expect(light.canvas.gridMode).toBe(false);
    expect(light.tokens).toEqual(PROTOCOL_STYLE_PRESETS.light.tokens);
    expect(light.canvas.background).toBe(PROTOCOL_STYLE_PRESETS.light.canvas.background);
    expect(matchingProtocolStylePreset(light)).toBe("light");

    const contrast = applyProtocolStylePreset(light, "high_contrast");
    expect(matchingProtocolStylePreset(contrast)).toBe("high_contrast");
    expect(contrast.tokens.border).toBe("#ffffff");
    expect(contrast.canvas.stroke).toBe("#ffffff");

    const dark = applyProtocolStylePreset(contrast, "dark");
    expect(matchingProtocolStylePreset(dark)).toBe("dark");
    expect(dark.tokens).toEqual(PROTOCOL_STYLE_PRESETS.dark.tokens);
  });
});
