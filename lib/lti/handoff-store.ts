/**
 * Optional same-instance cache of deep-link editor handoff state.
 * Auth and complete use the signed token; BroadcastChannel / postMessage return
 * the result. Poll may see this cache on one isolate and "open" on another.
 */

import type { LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import {
  type LtiDeepLinkHandoffRecord,
  type LtiDeepLinkHandoffStatus,
  LTI_DEEP_LINK_HANDOFF_TTL_MS,
} from "@/lib/lti/handoff";
import type { LtiLaunchSession } from "@/lib/lti/session";

const HANDOFF_STORE_GLOBAL = "__usLtiDeepLinkHandoffStore";

type Memory = {
  rows: Map<string, LtiDeepLinkHandoffRecord>;
};

function memory(): Memory {
  const scope = globalThis as typeof globalThis & { [HANDOFF_STORE_GLOBAL]?: Memory };
  if (!scope[HANDOFF_STORE_GLOBAL]) {
    scope[HANDOFF_STORE_GLOBAL] = { rows: new Map() };
  }
  return scope[HANDOFF_STORE_GLOBAL];
}

export function resetDeepLinkHandoffs(): void {
  memory().rows.clear();
}

function isFresh(row: LtiDeepLinkHandoffRecord, now = Date.now()): boolean {
  const expires = Date.parse(row.expiresAt);
  return Number.isFinite(expires) && expires > now;
}

export async function createDeepLinkHandoff(
  session: LtiLaunchSession,
  now = Date.now(),
): Promise<LtiDeepLinkHandoffRecord> {
  const row: LtiDeepLinkHandoffRecord = {
    handoffId: crypto.randomUUID(),
    launchId: session.launchId,
    organizationId: session.organizationId,
    platformId: session.platformId,
    issuer: session.issuer,
    clientId: session.clientId,
    status: "open",
    item: null,
    expiresAt: new Date(now + LTI_DEEP_LINK_HANDOFF_TTL_MS).toISOString(),
  };
  memory().rows.set(row.handoffId, row);
  return row;
}

export async function getDeepLinkHandoff(
  handoffId: string,
  now = Date.now(),
): Promise<LtiDeepLinkHandoffRecord | null> {
  const id = String(handoffId || "").trim();
  if (!id) return null;
  const row = memory().rows.get(id);
  if (!row || !isFresh(row, now)) return null;
  return row;
}

export async function completeDeepLinkHandoff(input: {
  handoffId: string;
  launchId: string;
  organizationId: string;
  item: LtiDeepLinkCatalogItem;
  session?: LtiLaunchSession;
  now?: number;
}): Promise<LtiDeepLinkHandoffRecord | null> {
  const row = await getDeepLinkHandoff(input.handoffId, input.now);
  if (row) {
    if (row.launchId !== input.launchId) return null;
    if (row.organizationId !== input.organizationId) return null;
    if (row.status === "cancelled") return null;
    const next: LtiDeepLinkHandoffRecord = {
      ...row,
      status: "complete",
      item: input.item,
    };
    memory().rows.set(row.handoffId, next);
    return next;
  }
  const session = input.session;
  if (!session || session.launchId !== input.launchId) return null;
  if (session.organizationId !== input.organizationId) return null;
  const created: LtiDeepLinkHandoffRecord = {
    handoffId: input.handoffId,
    launchId: session.launchId,
    organizationId: session.organizationId,
    platformId: session.platformId,
    issuer: session.issuer,
    clientId: session.clientId,
    status: "complete",
    item: input.item,
    expiresAt: new Date((input.now ?? Date.now()) + LTI_DEEP_LINK_HANDOFF_TTL_MS).toISOString(),
  };
  memory().rows.set(created.handoffId, created);
  return created;
}

export async function cancelDeepLinkHandoff(input: {
  handoffId: string;
  launchId: string;
  now?: number;
}): Promise<LtiDeepLinkHandoffRecord | null> {
  const row = await getDeepLinkHandoff(input.handoffId, input.now);
  if (!row) return null;
  if (row.launchId !== input.launchId) return null;
  if (row.status === "complete") return row;
  const next: LtiDeepLinkHandoffRecord = { ...row, status: "cancelled", item: null };
  memory().rows.set(row.handoffId, next);
  return next;
}

export function handoffMatchesLaunch(
  row: LtiDeepLinkHandoffRecord,
  session: LtiLaunchSession,
): boolean {
  return (
    row.launchId === session.launchId &&
    row.organizationId === session.organizationId &&
    row.platformId === session.platformId
  );
}

export function publicHandoffState(row: LtiDeepLinkHandoffRecord): {
  handoffId: string;
  status: LtiDeepLinkHandoffStatus;
  item: LtiDeepLinkCatalogItem | null;
} {
  return {
    handoffId: row.handoffId,
    status: row.status,
    item: row.status === "complete" ? row.item : null,
  };
}
