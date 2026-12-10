import { NextRequest, NextResponse } from "next/server";
import { readdir } from "node:fs/promises";
import path from "node:path";
import {
  formatAestheticName,
  resolveFlowAestheticPackages,
  type AestheticPackage,
} from "@/lib/aesthetics";
import { applyRookmereLearnerChrome } from "@/lib/demo/rookmere-brand";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadOrgAesthetics } from "@/lib/organization/aesthetics-store";
import { resolveSidebarStyleForProtocol } from "@/lib/organization/protocol-settings-store";
import {
  EMPTY_SESSION_SIDEBAR_STYLE,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const AESTHETICS_DIR = path.join(process.cwd(), "public", "aesthetics");

function parseId(value: string | null): string | null {
  const id = String(value || "").trim();
  return id || null;
}

async function scopedOrgAesthetics(
  organizationId: string,
  protocolSettingId: string | null,
): Promise<{ urls: string[]; style: SessionSidebarStyle }> {
  const admin = createAdminClient();
  const style = await resolveSidebarStyleForProtocol(
    admin,
    organizationId,
    protocolSettingId,
  );
  const loaded = await loadOrgAesthetics(admin, organizationId);
  return applyRookmereLearnerChrome(organizationId, {
    urls: loaded.ok ? loaded.stored.urls : [],
    style,
  });
}

function randomItem<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

async function listSystemPackages(): Promise<AestheticPackage[]> {
  const entries = await readdir(AESTHETICS_DIR, { withFileTypes: true });
  const packages = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map(async (entry): Promise<AestheticPackage | null> => {
        const files = await readdir(path.join(AESTHETICS_DIR, entry.name), { withFileTypes: true });
        const images = files
          .filter((file) => file.isFile() && IMAGE_EXTENSIONS.has(path.extname(file.name).toLowerCase()))
          .map((file) => `/aesthetics/${entry.name}/${file.name}`)
          .sort();

        if (images.length === 0) return null;

        return {
          id: entry.name,
          name: formatAestheticName(entry.name),
          images,
          previewImage: randomItem(images),
        };
      }),
  );
  return packages.filter((pkg): pkg is AestheticPackage => Boolean(pkg));
}

/**
 * Aesthetics for a learner session. Pass organization_id (and optional
 * protocol_setting_id) to load that flow's org. With no org id, return the
 * system packs only — never the signed-in viewer's active org.
 */
export async function GET(req: NextRequest) {
  try {
    const organizationId = parseId(req.nextUrl.searchParams.get("organization_id"));
    const protocolSettingId = parseId(req.nextUrl.searchParams.get("protocol_setting_id"));
    const scoped = organizationId
      ? await scopedOrgAesthetics(organizationId, protocolSettingId)
      : { urls: [] as string[], style: EMPTY_SESSION_SIDEBAR_STYLE };

    const resolved = resolveFlowAestheticPackages({
      protocolStill: scoped.style.backgroundImage,
      orgCustomUrls: scoped.urls,
    });
    if (resolved.source !== "system") {
      return NextResponse.json({
        packages: resolved.packages,
        source: resolved.source,
        locked: resolved.locked,
        sidebarStyle: scoped.style,
      });
    }

    const packages = await listSystemPackages();
    return NextResponse.json({
      packages,
      source: "system",
      locked: false,
      sidebarStyle: scoped.style,
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return NextResponse.json({ packages: [], sidebarStyle: EMPTY_SESSION_SIDEBAR_STYLE });
    }
    console.error("Failed to load aesthetics packages", error);
    return NextResponse.json({ packages: [] }, { status: 500 });
  }
}
