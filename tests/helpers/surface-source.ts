import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "../..");

export function readRepo(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

/** Live board surface: Unsys Canvas host + PoW adapter + open-scene sanitizer. */
export function readUnsysCanvasSurface(): string {
  const parts = [
    readRepo("components/unsys-canvas/unsys-canvas-host.tsx"),
    readRepo("lib/unsys-canvas/unsys-canvas-pow-adapter.ts"),
    readRepo("lib/unsys-canvas/unsys-canvas-host-commands.ts"),
    readRepo("lib/unsys-canvas/unsys-canvas-opening-scene.ts"),
    readRepo("lib/work-canvas/work-canvas-open-scene.ts"),
  ];
  const dir = join(ROOT, "lib/unsys-canvas");
  try {
    for (const name of readdirSync(dir).sort()) {
      if (name.endsWith(".ts") || name.endsWith(".tsx")) {
        parts.push(readFileSync(join(dir, name), "utf8"));
      }
    }
  } catch {
    // Directory optional.
  }
  return parts.join("\n");
}

export function readDashboardSurface(): string {
  return "";
}

export function readSessionViewSurface(): string {
  const dir = join(ROOT, "components/session-view");
  const parts: string[] = [];
  try {
    for (const name of readdirSync(dir).sort()) {
      if (name.endsWith(".ts") || name.endsWith(".tsx")) {
        parts.push(readFileSync(join(dir, name), "utf8"));
      }
    }
  } catch {
    // Directory optional.
  }
  return parts.join("\n");
}

export function readMcpSurface(): string {
  const dir = join(ROOT, "lib/pow-api/mcp-tools");
  const parts = [readRepo("lib/pow-api/mcp-proof-of-work-server.ts")];
  for (const name of readdirSync(dir).sort()) {
    if (name.endsWith(".ts")) parts.push(readFileSync(join(dir, name), "utf8"));
  }
  return parts.join("\n");
}

export function readTapScoreSurface(): string {
  const dir = join(ROOT, "components/verify-session");
  const parts = [readRepo("components/VerifySessionClient.tsx")];
  try {
    for (const name of readdirSync(dir).sort()) {
      if (name.endsWith(".ts") || name.endsWith(".tsx")) {
        parts.push(readFileSync(join(dir, name), "utf8"));
      }
    }
  } catch {
    // Directory is created as TAP extracts land.
  }
  return parts.join("\n");
}

/** Exercise TAP UI was deleted. Callers should assert the files are gone. */
export const EXERCISE_TAP_DELETED_PATHS = [
  "components/ExerciseTapClient.tsx",
  "components/exercise-tap/ExerciseTapShell.tsx",
  "components/exercise-tap/exercise-tap-phases.tsx",
] as const;
