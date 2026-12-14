import { NextRequest, NextResponse } from "next/server";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { formatAestheticName, type AestheticPackage } from "@/lib/aesthetics";
import { EMPTY_SESSION_SIDEBAR_STYLE } from "@/lib/session-sidebar-style";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const AESTHETICS_DIR = path.join(process.cwd(), "public", "aesthetics");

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
 * System still catalog only. organization_id / protocol_setting_id are accepted
 * and ignored: hosted screens no longer apply org palettes or custom stills.
 */
export async function GET(req: NextRequest) {
  void req.nextUrl.searchParams.get("organization_id");
  void req.nextUrl.searchParams.get("protocol_setting_id");
  try {
    const packages = await listSystemPackages();
    return NextResponse.json({
      packages,
      source: "system",
      locked: false,
      sidebarStyle: EMPTY_SESSION_SIDEBAR_STYLE,
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return NextResponse.json({ packages: [], sidebarStyle: EMPTY_SESSION_SIDEBAR_STYLE });
    }
    console.error("Failed to load aesthetics packages", error);
    return NextResponse.json({ packages: [] }, { status: 500 });
  }
}
