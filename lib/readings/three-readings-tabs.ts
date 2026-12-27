/**
 * Group readings switcher: Reference Proximity, Mental Model Maturity, AI use, Skills Model.
 */

export const THREE_READING_TAB_IDS = ["reference", "maturity", "ai", "work"] as const;

export type ThreeReadingTabId = (typeof THREE_READING_TAB_IDS)[number];

export type ThreeReadingTab = {
  id: ThreeReadingTabId;
  label: string;
  hint: string;
};

export const THREE_READING_TABS: readonly ThreeReadingTab[] = [
  { id: "reference", label: "Reference Proximity", hint: "Cosine" },
  { id: "maturity", label: "Mental Model Maturity", hint: "[0, 1]" },
  { id: "ai", label: "AI use", hint: "Helper" },
  { id: "work", label: "Skills Model", hint: "3+ sessions" },
];

export function isThreeReadingTabId(value: string): value is ThreeReadingTabId {
  return (THREE_READING_TAB_IDS as readonly string[]).includes(value);
}

export function threeReadingTabFromKey(
  current: ThreeReadingTabId,
  key: string,
): ThreeReadingTabId | null {
  const index = THREE_READING_TAB_IDS.indexOf(current);
  if (index < 0) return null;
  const last = THREE_READING_TAB_IDS.length - 1;
  if (key === "ArrowRight" || key === "ArrowDown") {
    return THREE_READING_TAB_IDS[(index + 1) % THREE_READING_TAB_IDS.length]!;
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return THREE_READING_TAB_IDS[(index + last) % THREE_READING_TAB_IDS.length]!;
  }
  if (key === "Home") return THREE_READING_TAB_IDS[0]!;
  if (key === "End") return THREE_READING_TAB_IDS[last]!;
  return null;
}
