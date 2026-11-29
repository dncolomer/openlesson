import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseProtocolSettingsWriteBody,
  PROTOCOL_SETTING_STYLE_FIELD_MAP,
} from "@/lib/organization/protocol-settings-write";
import { EMPTY_SESSION_SIDEBAR_STYLE } from "@/lib/session-sidebar-style";
import { hashPrivateToken } from "@/lib/private-token";
import {
  getInterfaceTokenByRaw,
  interfaceTokenPath,
  mintInterfaceToken,
  resetInterfaceTokensStore,
} from "@/lib/interface-tokens";
import { AGENT_TOOL_SURFACE } from "@/lib/pow-api/agent-tool-surface";
import { PROTOCOL_SETTINGS_API_BASE } from "@/lib/api/agent-api-paths";
import { ProtocolSettingsError } from "@/lib/organization/protocol-settings";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("protocol settings write API (no prompt)", () => {
  it("maps paintable parts and rejects prompt plus unknown keys", () => {
    expect(PROTOCOL_SETTING_STYLE_FIELD_MAP.map((row) => row.field)).toEqual([
      "style.tokens.background",
      "style.tokens.panel",
      "style.tokens.border",
      "style.tokens.text",
      "style.tokens.muted",
      "style.tokens.accent",
      "style.tokens.overlay",
      "style.canvas.background",
      "style.canvas.stroke",
      "style.canvas.zen_mode",
      "style.canvas.grid_mode",
      "style.background_image",
    ]);
    expect(() =>
      parseProtocolSettingsWriteBody({ prompt: "make it look like a bank" }),
    ).toThrow(ProtocolSettingsError);
    expect(() => parseProtocolSettingsWriteBody({ vibe: "noir" })).toThrow(/Unknown field/);
    const parsed = parseProtocolSettingsWriteBody(
      {
        name: "Night rail",
        preset: "light",
        style: { canvas: { zen_mode: false }, background_image: "https://example.com/a.png" },
      },
      EMPTY_SESSION_SIDEBAR_STYLE,
    );
    expect(parsed.name).toBe("Night rail");
    expect(parsed.preset).toBe("light");
    expect(parsed.style?.canvas.zenMode).toBe(false);
    expect(parsed.style?.backgroundImage).toBe("https://example.com/a.png");
    expect(parsed.style?.tokens.background).toBe("#f4f1ea");
  });

  it("ships v3 write routes, prepare/preview rooms, and Bearer keys", () => {
    expect(PROTOCOL_SETTINGS_API_BASE).toBe("/api/v3/protocol-settings");
    for (const rel of [
      "app/api/v3/protocol-settings/route.ts",
      "app/api/v3/protocol-settings/[id]/route.ts",
      "app/api/v3/protocol-settings/[id]/assets/route.ts",
      "app/api/v3/protocol-settings/[id]/preview/route.ts",
      "app/api/v3/protocols/[protocolId]/prepare-board/route.ts",
      "app/api/v3/protocols/[protocolId]/links/route.ts",
      "app/api/v3/protocols/[protocolId]/links/[linkId]/route.ts",
      "app/prepare/[token]/page.tsx",
      "app/preview/[token]/page.tsx",
      "app/api/prepare/[token]/route.ts",
      "components/verification-interface-frame.tsx",
    ]) {
      expect(existsSync(join(ROOT, rel)), rel).toBe(true);
    }
    expect(read("app/api/v3/pow/keys/route.ts")).toContain("createOrgApiKey");
    expect(read("app/api/v3/pow/keys/route.ts")).not.toContain("export * from");
    expect(read("components/verification-interface-frame.tsx")).toContain("data-prepare-board");
    expect(read("components/verification-interface-frame.tsx")).toContain("data-settings-preview");
    expect(read("components/verification-interface-frame.tsx")).toContain("inertCommands");
    expect(read("components/verification-interface-frame.tsx")).toContain("MobileBlockScreen");
    expect(read("app/robots.ts")).toContain("/prepare");
    expect(read("proxy.ts")).toContain("/prepare/");
    const names = AGENT_TOOL_SURFACE.map((tool) => tool.name);
    expect(names).toContain("create_protocol_setting");
    expect(names).toContain("preview_protocol_setting");
    expect(names).toContain("prepare_protocol_board");
    expect(names).toContain("create_protocol_link");
  });

  it("mints hashed interface tokens with a 24h default", async () => {
    resetInterfaceTokensStore("memory");
    const minted = await mintInterfaceToken({
      kind: "prepare_board",
      organizationId: "org-1",
      protocolId: "proto-1",
    });
    expect(interfaceTokenPath("prepare_board", minted.token)).toBe(
      `/prepare/${encodeURIComponent(minted.token)}`,
    );
    expect(hashPrivateToken(minted.token)).toHaveLength(64);
    const found = await getInterfaceTokenByRaw(minted.token);
    expect(found?.protocolId).toBe("proto-1");
    expect(await getInterfaceTokenByRaw("nope")).toBeNull();
  });
});
