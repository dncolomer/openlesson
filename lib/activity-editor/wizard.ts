export const ACTIVITY_EDITOR_WIZARD_STEPS = [
  { id: 1 as const, title: "Task & timing" },
  { id: 2 as const, title: "Canvas, tools & language" },
  { id: 3 as const, title: "Reference solve & create" },
];

export type ActivityEditorWizardStepId = (typeof ACTIVITY_EDITOR_WIZARD_STEPS)[number]["id"];

export function activityEditorWizardStep(
  value: unknown,
): ActivityEditorWizardStepId {
  const n = Math.round(Number(value));
  if (n === 2 || n === 3) return n;
  return 1;
}
