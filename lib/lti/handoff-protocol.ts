import type { LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";

export const LTI_DEEP_LINK_HANDOFF_MESSAGE = "us-lti-dl";

export type LtiDeepLinkHandoffClientMessage = {
  type: typeof LTI_DEEP_LINK_HANDOFF_MESSAGE;
  handoffId: string;
  status: "complete" | "cancelled";
  item?: LtiDeepLinkCatalogItem | null;
};

export function deepLinkHandoffChannelName(handoffId: string): string {
  return `${LTI_DEEP_LINK_HANDOFF_MESSAGE}:${String(handoffId || "").trim()}`;
}

export function catalogItemFields(item: LtiDeepLinkCatalogItem): Record<string, string> {
  if (item.type === "protocol") {
    return {
      type: "protocol",
      id: item.id,
      name: item.name,
      publicToken: item.publicToken,
    };
  }
  if (item.type === "region") {
    return {
      type: "region",
      id: item.id,
      name: item.name,
    };
  }
  return { type: "create_region" };
}

export function parseDeepLinkHandoffMessage(
  data: unknown,
  handoffId: string,
): LtiDeepLinkHandoffClientMessage | null {
  if (!data || typeof data !== "object") return null;
  const parsed = data as LtiDeepLinkHandoffClientMessage;
  if (parsed.type !== LTI_DEEP_LINK_HANDOFF_MESSAGE) return null;
  if (String(parsed.handoffId || "") !== handoffId) return null;
  if (parsed.status !== "complete" && parsed.status !== "cancelled") return null;
  return parsed;
}
