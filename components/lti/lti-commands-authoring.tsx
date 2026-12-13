"use client";

/**
 * Host authoring helper: drafts canvas-schema command JSON and previews with
 * UnsysCanvas (`commandsConfig` + `commandBridge`).
 */

import { useMemo, useState } from "react";
import { UnsysCanvas } from "unsys-canvas";
import "unsys-canvas/styles.css";
import { parseProblemCommandsConfig } from "@/lib/extended-commands/parse";
import { COMMAND_AUTHORING_DRAFT_PATH } from "@/lib/extended-commands/types";
import { createHostCommandBridge } from "@/lib/unsys-canvas/extended-commands-from-canvas";

const LABEL = "font-mono text-[10px] uppercase tracking-[2px] text-[var(--lti-subtle)]";
const FIELD = "lti-field mt-2 w-full rounded-none px-4 py-2.5 text-sm";
const BTN =
  "lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium";

const EMPTY_SCENE = { elements: [], appState: {}, files: {} };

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
  const config = useMemo(() => {
    try {
      const raw = json.trim() ? JSON.parse(json) : null;
      return parseProblemCommandsConfig(raw, { strict: false });
    } catch {
      return null;
    }
  }, [json]);
  const commandBridge = useMemo(
    () => createHostCommandBridge({ preview: true, commandsConfig: config }),
    [config],
  );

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
        setMessage(payload?.error?.message || "Could not draft commands");
        return;
      }
      setJson(typeof payload.json === "string" ? payload.json : JSON.stringify(payload.commands, null, 2));
      setMessage(payload.source === "llm" ? "Drafted from the problem." : "Drafted a starting command set.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-3" data-lti-commands-authoring="">
      <label className="block">
        <span className={LABEL}>Extended Commands JSON (optional)</span>
        <textarea
          className={`${FIELD} min-h-28 resize-y font-mono text-xs`}
          name="commands"
          value={json}
          onChange={(event) => setJson(event.target.value)}
          placeholder='{ "version": 1, "commands": [] }'
          spellCheck={false}
        />
      </label>
      <p className="text-sm text-[var(--lti-muted)]">
        Commands live in the canvas side panel. Submitted values are recorded for the professor;
        nothing is graded from this JSON.
      </p>
      <button type="button" className={BTN} disabled={busy} onClick={() => void draft()}>
        {busy ? "Drafting…" : "Draft commands from the problem"}
      </button>
      {message ? <p className="text-sm text-[var(--lti-muted)]">{message}</p> : null}
      {config?.commands.length ? (
        <div className="h-[28rem] border border-[var(--lti-subtle)]/40" data-lti-commands-preview="">
          <p className={`${LABEL} px-3 pt-3`}>Live preview (Unsys Canvas)</p>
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
