import { resetDurableIntegrationStore } from "@/lib/signed-launch/durable-store";

const STORE = "__usSignedLaunchConsumed";

type Memory = {
  used: Map<string, number>;
};

function memory(): Memory {
  const scope = globalThis as typeof globalThis & { [STORE]?: Memory };
  if (!scope[STORE]) scope[STORE] = { used: new Map() };
  return scope[STORE];
}

export function resetSignedLaunchConsumeStore(): void {
  memory().used.clear();
  resetDurableIntegrationStore();
}

export function isSignedLaunchConsumed(jti: string, now = Date.now()): boolean {
  const id = String(jti || "").trim();
  if (!id) return true;
  const exp = memory().used.get(id);
  if (exp == null) return false;
  if (exp <= now) {
    memory().used.delete(id);
    return false;
  }
  return true;
}

export function consumeSignedLaunchJti(jti: string, expMs: number): boolean {
  const id = String(jti || "").trim();
  if (!id) return false;
  if (isSignedLaunchConsumed(id)) return false;
  memory().used.set(id, expMs);
  return true;
}
