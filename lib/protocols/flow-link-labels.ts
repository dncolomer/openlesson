const FLOW_LINK_LABEL_MAX = 40;

export function normalizeFlowLinkLabel(value: unknown): string | null {
  const label = String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!label) return null;
  return label.slice(0, FLOW_LINK_LABEL_MAX);
}

export function flowLinkLabelKind(
  label: string | null | undefined,
): "test" | "reference" | "ai_use" | "custom" {
  const normalized = normalizeFlowLinkLabel(label);
  if (!normalized || normalized.toLowerCase() === "test") return "test";
  if (normalized.toLowerCase() === "reference") return "reference";
  if (normalized.toLowerCase() === "ai-use" || normalized.toLowerCase() === "ai_use") {
    return "ai_use";
  }
  return "custom";
}

export function flowLinkDefinesReference(label: string | null | undefined): boolean {
  const kind = flowLinkLabelKind(label);
  return kind !== "test" && kind !== "ai_use";
}

export function flowLinkIsAiUse(label: string | null | undefined): boolean {
  return flowLinkLabelKind(label) === "ai_use";
}
