"use client";

/**
 * Host authoring helper: drafts canvas-schema command JSON and previews with
 * UnsysCanvas (`commandsConfig` + `commandBridge`).
 */

import { useMemo, useState } from "react";
import { UnsysCanvas } from "unsys-canvas";
import "unsys-canvas/styles.css";
import {
  LTI_BTN,
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
  LTI_TOGGLE_CARD,
} from "@/components/lti/lti-deep-link-chrome";
import { COMMAND_AUTHORING_DRAFT_PATH } from "@/lib/extended-commands/types";
import {
  CANVAS_POWER_TOOLS,
  commandsJsonFromStudentTools,
  parsedCommandsFromJson,
  STUDENT_TOOL_PRESETS,
  studentToolsFromCommandsJson,
  type ExtraStudentTool,
  type StudentToolId,
} from "@/lib/lti/student-tools";
import { createHostCommandBridge } from "@/lib/unsys-canvas/extended-commands-from-canvas";

const EMPTY_SCENE = { elements: [], appState: {}, files: {} };

function togglePreset(current: readonly StudentToolId[], id: StudentToolId): StudentToolId[] {
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
}

function toggleId(current: readonly string[], id: string): string[] {
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
}

function ToolMark({ on }: { on: boolean }) {
  return (
    <span
      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center border border-[var(--lti-border)] ${
        on ? "bg-[var(--lti-btn-bg)]" : "bg-transparent"
      }`}
      aria-hidden="true"
    />
  );
}

export function LtiCommandsAuthoring({
  getTitle,
  getProblem,
}: {
  getTitle: () => string;
  getProblem: () => string;
}) {
  const [json, setJson] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const selection = useMemo(() => studentToolsFromCommandsJson(json), [json]);
  const config = useMemo(() => parsedCommandsFromJson(json), [json]);
  const commandBridge = useMemo(
    () => createHostCommandBridge({ preview: true, commandsConfig: config }),
    [config],
  );
  const noneSelected = selection.presetIds.length === 0 && selection.extra.length === 0;

  function writeTools(input: {
    presetIds: readonly StudentToolId[];
    powerToolIds?: readonly string[];
    extra?: ExtraStudentTool[];
  }) {
    setJson(
      commandsJsonFromStudentTools({
        presetIds: input.presetIds,
        powerToolIds: input.powerToolIds ?? selection.powerToolIds,
        extraNames: (input.extra ?? selection.extra).map((row) => row.name),
        previousJson: json,
      }),
    );
  }

  async function draft() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(COMMAND_AUTHORING_DRAFT_PATH, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: getTitle(), problem: getProblem() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(payload?.error?.message || "Could not suggest tools");
        return;
      }
      const next =
        typeof payload.json === "string"
          ? payload.json
          : payload.commands
            ? JSON.stringify(payload.commands, null, 2)
            : "";
      const drafted = studentToolsFromCommandsJson(next);
      setJson(
        commandsJsonFromStudentTools({
          presetIds: drafted.presetIds,
          powerToolIds: selection.powerToolIds,
          extraNames: drafted.extra.map((row) => row.name),
          previousJson: next,
        }),
      );
      setMessage(
        payload.source === "llm"
          ? "Suggested tools from this problem."
          : "Suggested a starting set of tools.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 space-y-5" data-lti-commands-authoring="" data-lti-student-tools="">
      <div>
        <p className={LTI_LABEL}>Student tools</p>
        <h2 className="mt-2 text-lg">What can students use while they work?</h2>
      </div>

      <section data-lti-student-input="">
        <p className={LTI_LABEL}>Student input</p>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">
          The default is None: students just work on the canvas. Switch on optional ways to hand
          something in.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            className={LTI_TOGGLE_CARD}
            aria-pressed={noneSelected}
            data-lti-student-input-none=""
            onClick={() => writeTools({ presetIds: [], extra: [] })}
          >
            <ToolMark on={noneSelected} />
            <span className="min-w-0">
              <span className="block text-sm">None</span>
              <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
                Students just work on the canvas.
              </span>
            </span>
          </button>
          {STUDENT_TOOL_PRESETS.map((tool) => {
            const on = selection.presetIds.includes(tool.id);
            return (
              <button
                key={tool.id}
                type="button"
                className={LTI_TOGGLE_CARD}
                aria-pressed={on}
                data-lti-student-tool={tool.id}
                data-lti-student-tool-on={on ? "" : undefined}
                onClick={() => writeTools({ presetIds: togglePreset(selection.presetIds, tool.id) })}
              >
                <ToolMark on={on} />
                <span className="min-w-0">
                  <span className="block text-sm">{tool.name}</span>
                  <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
                    {tool.description}
                  </span>
                </span>
              </button>
            );
          })}
          {selection.extra.map((tool) => (
            <button
              key={tool.name}
              type="button"
              className={LTI_TOGGLE_CARD}
              aria-pressed
              data-lti-student-tool-extra={tool.name}
              onClick={() =>
                writeTools({
                  presetIds: selection.presetIds,
                  extra: selection.extra.filter((row) => row.name !== tool.name),
                })
              }
            >
              <ToolMark on />
              <span className="min-w-0">
                <span className="block text-sm">{tool.label}</span>
                <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
                  {tool.description}
                </span>
              </span>
            </button>
          ))}
        </div>
        <button type="button" className={`${LTI_BTN} mt-3`} disabled={busy} onClick={() => void draft()}>
          {busy ? "Suggesting…" : "Suggest tools for this problem"}
        </button>
        {message ? <p className="mt-2 text-sm text-[var(--lti-muted)]">{message}</p> : null}
      </section>

      <section data-lti-power-tools="">
        <p className={LTI_LABEL}>Power tools</p>
        <p className={`${LTI_HINT} mt-2`}>
          These tools use AI on the board, on the spot, to help the student break things down.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {CANVAS_POWER_TOOLS.map((tool) => {
            const on = selection.powerToolIds.includes(tool.id);
            return (
              <button
                key={tool.id}
                type="button"
                className={LTI_TOGGLE_CARD}
                aria-pressed={on}
                data-lti-power-tool={tool.id}
                onClick={() =>
                  writeTools({
                    presetIds: selection.presetIds,
                    powerToolIds: toggleId(selection.powerToolIds, tool.id),
                  })
                }
              >
                <ToolMark on={on} />
                <span className="min-w-0">
                  <span className="block text-sm">{tool.name}</span>
                  <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
                    {tool.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <details
        className="border border-[var(--lti-border)] bg-[var(--lti-input-bg)] px-3 py-2"
        data-lti-commands-advanced=""
        open={advancedOpen}
        onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
      >
        <summary className="cursor-pointer text-sm">Advanced</summary>
        <label className="mt-3 block">
          <span className={LTI_LABEL}>Commands JSON</span>
          <textarea
            className={`${LTI_FIELD} min-h-28 resize-y font-mono text-xs`}
            value={json}
            onChange={(event) => setJson(event.target.value)}
            placeholder='{ "version": 1, "commands": [] }'
            spellCheck={false}
            data-lti-commands-json=""
          />
        </label>
        <p className={LTI_HINT}>
          Input tools appear in the canvas side panel. Submitted values are recorded for you; this
          JSON does not grade anyone.
        </p>
      </details>
      <input type="hidden" name="commands" value={json} />
      {config?.commands.length ? (
        <div className="h-[28rem] border border-[var(--lti-subtle)]/40" data-lti-commands-preview="">
          <p className={`${LTI_LABEL} px-3 pt-3`}>Live preview</p>
          <UnsysCanvas
            boardId="authoring-preview"
            initialScene={EMPTY_SCENE}
            onSceneChange={() => {}}
            onAsk={async () => ({ text: "" })}
            commandsConfig={config}
            commandBridge={commandBridge}
            actor={{ id: "author", label: "Author" }}
            viewModeEnabled
          />
        </div>
      ) : null}
    </div>
  );
}
