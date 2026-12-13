import type { ProblemCommandsConfig } from "@/lib/extended-commands/types";

/**
 * University cantilever example — fixture/test only, not a built-in handler set.
 * Field names follow unsys-canvas FieldSpec (`name`, option `value`).
 */
export const CANTILEVER_COMMANDS_FIXTURE: ProblemCommandsConfig = {
  version: 1,
  sidePanel: {
    tabs: [
      { id: "design", label: "Design" },
      { id: "notes", label: "Notes" },
    ],
  },
  commands: [
    {
      name: "submit_design_values",
      label: "Submit design values",
      description: "Record the section and load you are using. This is not scored.",
      tab: "design",
      handler: { kind: "record" },
      output: { renderer: "key_values", keepHistory: true },
      inputs: [
        {
          type: "number",
          name: "length_m",
          label: "Length",
          min: 0.1,
          max: 20,
          step: 0.01,
          required: true,
        },
        {
          type: "number",
          name: "point_load_n",
          label: "Point load",
          min: 0,
          required: true,
        },
        {
          type: "choice",
          name: "section",
          label: "Section",
          required: true,
          options: [
            { value: "rect_20x40", label: "20 × 40 mm rectangle" },
            { value: "ibeam_80", label: "80 mm I-beam" },
          ],
        },
      ],
    },
    {
      name: "note_assumption",
      label: "Note an assumption",
      description: "Write a modelling assumption so the professor can see it later.",
      tab: "notes",
      handler: { kind: "record" },
      output: { renderer: "text", keepHistory: true },
      inputs: [
        {
          type: "text",
          name: "assumption",
          label: "Assumption",
          max: 800,
          required: true,
          placeholder: "Linear elasticity, small deflection, load at the free end…",
        },
      ],
    },
    {
      name: "mark_ready_for_review",
      label: "Mark ready for review",
      description: "Tell the professor this attempt is ready. There is no mark attached.",
      handler: { kind: "record" },
      output: { renderer: "text" },
      inputs: [],
    },
  ],
};
