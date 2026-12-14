/**
 * Short-lived deep-link editor handoff state in process memory.
 * BroadcastChannel / postMessage is the primary return path; poll is same-instance fallback.
 * No database writes — keeps this off production tables.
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
  now?: number;
}): Promise<LtiDeepLinkHandoffRecord | null> {
  const row = await getDeepLinkHandoff(input.handoffId, input.now);
  if (!row) return null;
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
