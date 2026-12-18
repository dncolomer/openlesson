/**
 * Group three-readings switcher: Reference, Skills, and AI use.
 */

export const THREE_READING_TAB_IDS = ["reference", "work", "ai"] as const;

export type ThreeReadingTabId = (typeof THREE_READING_TAB_IDS)[number];

export type ThreeReadingTab = {
  id: ThreeReadingTabId;
  label: string;
  hint: string;
};

export const THREE_READING_TABS: readonly ThreeReadingTab[] = [
  { id: "reference", label: "Reference", hint: "Distance" },
  { id: "work", label: "Skills", hint: "Taxonomies" },
  { id: "ai", label: "AI use", hint: "Helper" },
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
