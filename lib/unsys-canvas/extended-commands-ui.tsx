"use client";

/**
 * WILL COME FROM unsys-canvas.
 *
 * Temporary host stand-in for the package Extended Commands panel
 * (field widgets, tabs, Run, output log). OpenLesson must not keep a
 * parallel product sidebar. Delete this file when `unsys-canvas` exports
 * the same renderer and UnsysCanvas reads `commandsConfig` + `commandBridge`.
 */

import { useMemo, useState } from "react";
import type {
  CommandDef,
  CommandOutputRenderer,
  FieldSpec,
  ProblemCommandsConfig,
} from "@/lib/unsys-canvas/extended-commands-schema";
import {
  COMMAND_PRIVACY_SENTENCE,
  type CanvasCommandBridge,
} from "@/lib/unsys-canvas/extended-commands-from-canvas";

const EMPTY_COMMANDS: CommandDef[] = [];
const EMPTY_TABS: { id: string; label: string }[] = [];

const INPUT =
  "w-full rounded-none border border-white/30 bg-black px-2 py-1.5 text-sm text-white placeholder-neutral-500 focus:border-white/70 focus:outline-none";

function fieldName(commandName: string, fieldId: string, row?: number) {
  return row == null ? `${commandName}.${fieldId}` : `${commandName}.${fieldId}.${row}`;
}

function CommandFieldControl({
  commandName,
  field,
  value,
  onChange,
  row,
  disabled,
}: {
  commandName: string;
  field: FieldSpec;
  value: unknown;
  onChange: (next: unknown) => void;
  row?: number;
  disabled?: boolean;
}) {
  const name = fieldName(commandName, field.id, row);
  const labelId = `${name}-label`;

  if (field.type === "toggle") {
    const on = value === true;
    return (
      <label className="flex items-center gap-2 text-sm text-white">
        <input
          type="checkbox"
          name={name}
          aria-labelledby={labelId}
          checked={on}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span id={labelId}>{field.label}</span>
      </label>
    );
  }

  if (field.type === "number") {
    return (
      <label className="block space-y-1">
        <span id={labelId} className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
          {field.label}
          {field.unit ? ` (${field.unit})` : ""}
          {field.required ? " *" : ""}
        </span>
        <input
          type="number"
          name={name}
          aria-labelledby={labelId}
          className={INPUT}
          min={field.min}
          max={field.max}
          step={field.step ?? "any"}
          required={field.required}
          placeholder={field.placeholder}
          disabled={disabled}
          value={value == null ? "" : String(value)}
          onChange={(event) =>
            onChange(event.target.value === "" ? "" : Number(event.target.value))
          }
        />
      </label>
    );
  }

  if (field.type === "text") {
    const Tag = field.multiline ? "textarea" : "input";
    return (
      <label className="block space-y-1">
        <span id={labelId} className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
          {field.label}
          {field.required ? " *" : ""}
        </span>
        <Tag
          name={name}
          aria-labelledby={labelId}
          className={field.multiline ? `${INPUT} min-h-20 resize-y` : INPUT}
          maxLength={field.maxLength}
          required={field.required}
          placeholder={field.placeholder}
          disabled={disabled}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }

  if (field.type === "choice") {
    const multiple = field.multiple === true;
    const selected = multiple
      ? Array.isArray(value)
        ? value.map(String)
        : []
      : String(value ?? "");
    return (
      <fieldset className="space-y-1">
        <legend id={labelId} className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
          {field.label}
          {field.required ? " *" : ""}
        </legend>
        <div className="space-y-1" role={multiple ? "group" : "radiogroup"} aria-labelledby={labelId}>
          {field.options.map((option) => {
            const checked = multiple ? selected.includes(option.id) : selected === option.id;
            return (
              <label key={option.id} className="flex items-center gap-2 text-sm text-white">
                <input
                  type={multiple ? "checkbox" : "radio"}
                  name={name}
                  value={option.id}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => {
                    if (!multiple) {
                      onChange(option.id);
                      return;
                    }
                    const current = Array.isArray(selected) ? selected : [];
                    const next = checked
                      ? current.filter((id) => id !== option.id)
                      : [...current, option.id];
                    onChange(next);
                  }}
                />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  const rows = Array.isArray(value) ? value : [];
  return (
    <fieldset className="space-y-2">
      <legend id={labelId} className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
        {field.label}
        {field.required ? " *" : ""}
      </legend>
      {rows.map((rowValue, index) => (
        <div key={index} className="space-y-2 border border-white/20 p-2">
          {field.columns.map((column) => (
            <CommandFieldControl
              key={column.id}
              commandName={commandName}
              field={column}
              row={index}
              disabled={disabled}
              value={(rowValue as Record<string, unknown>)?.[column.id]}
              onChange={(next) => {
                const copy = rows.map((item) => ({ ...(item as Record<string, unknown>) }));
                copy[index] = { ...copy[index], [column.id]: next };
                onChange(copy);
              }}
            />
          ))}
          <button
            type="button"
            className="text-xs text-neutral-300 underline"
            aria-label={`Remove row ${index + 1} from ${field.label}`}
            disabled={disabled}
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
          >
            Remove row
          </button>
        </div>
      ))}
      <button
        type="button"
        className="text-xs text-white underline"
        aria-label={`Add a row to ${field.label}`}
        disabled={disabled || (field.maxRows != null && rows.length >= field.maxRows)}
        onClick={() => onChange([...rows, {}])}
      >
        Add row
      </button>
    </fieldset>
  );
}

type LogEntry = {
  id: string;
  command: string;
  label: string;
  status: string;
  output: unknown;
  renderer?: CommandOutputRenderer;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function resolveRenderer(entry: LogEntry): Exclude<CommandOutputRenderer, "auto"> {
  if (entry.renderer && entry.renderer !== "auto") return entry.renderer;
  const rec = asRecord(entry.output);
  if (Array.isArray(entry.output) || (rec && Array.isArray(rec.rows))) return "table";
  if (rec && Array.isArray(rec.bars)) return "readout_bars";
  if (rec && typeof rec.text === "string") return "text";
  if (rec) return "key_values";
  return "text";
}

function CommandOutputLog({ entries }: { entries: readonly LogEntry[] }) {
  if (!entries.length) {
    return (
      <p className="px-2 py-2 text-xs text-neutral-500" data-command-output-log-empty="">
        Run a command to see a receipt here. Output stays in this panel, not on the canvas.
      </p>
    );
  }
  return (
    <ol className="space-y-3 px-2 py-2" data-command-output-log="" aria-label="Command output log">
      {entries.map((entry) => {
        const renderer = resolveRenderer(entry);
        const rec = asRecord(entry.output);
        return (
          <li key={entry.id} className="border-t border-white/15 pt-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
              {entry.label} · {entry.status}
            </p>
            {renderer === "text" ? (
              <p className="mt-1 text-xs text-white">
                {typeof entry.output === "string"
                  ? entry.output
                  : String(rec?.text ?? JSON.stringify(entry.output))}
              </p>
            ) : null}
            {renderer === "key_values" && rec ? (
              <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                {Object.entries(rec).map(([key, item]) => (
                  <div key={key} className="contents">
                    <dt className="text-neutral-400">{key}</dt>
                    <dd className="text-white">{typeof item === "string" ? item : JSON.stringify(item)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {renderer === "table" ? (
              <p className="mt-1 text-xs text-white">{JSON.stringify(entry.output)}</p>
            ) : null}
            {renderer === "readout_bars" && Array.isArray(rec?.bars) ? (
              <ul className="mt-1 space-y-1">
                {(rec.bars as unknown[]).map((item, index) => {
                  const bar = asRecord(item) ?? {};
                  const n = Number(bar.value ?? bar.pct ?? 0);
                  const pct = Number.isFinite(n) ? Math.max(0, Math.min(100, n <= 1 ? n * 100 : n)) : 0;
                  return (
                    <li key={String(bar.label ?? index)}>
                      <div className="flex justify-between text-[10px] text-neutral-400">
                        <span>{String(bar.label ?? `Bar ${index + 1}`)}</span>
                        <span>{pct.toFixed(0)}%</span>
                      </div>
                      <div className="h-1.5 bg-white/10">
                        <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function CanvasExtendedCommandsPanel({
  config,
  commandBridge,
  boardId,
  actor,
  preview = false,
}: {
  config: ProblemCommandsConfig | null;
  commandBridge: CanvasCommandBridge | null;
  boardId: string;
  actor: { id: string; label?: string };
  preview?: boolean;
}) {
  const commands = config?.commands ?? EMPTY_COMMANDS;
  const tabs = config?.sidePanel?.tabs ?? EMPTY_TABS;
  const [tab, setTab] = useState(tabs[0]?.id ?? "");
  const [values, setValues] = useState<Record<string, Record<string, unknown>>>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const visible = useMemo(() => {
    if (!tabs.length) return commands;
    const current = tab || tabs[0]?.id;
    return commands.filter((command) => !command.tab || command.tab === current);
  }, [commands, tab, tabs]);

  if (!commands.length) return null;

  async function run(command: CommandDef) {
    if (!commandBridge) return;
    setBusy(command.name);
    const invocation_id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `inv-${Date.now()}`;
    try {
      const result = await commandBridge.invoke({
        command: command.name,
        invocation_id,
        board_id: boardId,
        actor,
        inputs: values[command.name] ?? {},
        client_time: new Date().toISOString(),
      });
      const entry: LogEntry = {
        id: invocation_id,
        command: command.name,
        label: command.label,
        status: result.status,
        output: result.output,
        renderer: command.output?.renderer,
      };
      setLog((prev) => (command.output?.keepHistory === false ? [entry] : [entry, ...prev]));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section
      data-unsys-canvas-extended-commands=""
      data-extended-commands-from-canvas=""
      className="flex min-h-0 flex-col border-b border-white/20"
      aria-label="Problem commands"
    >
      <p className="px-2 pt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
        Commands
      </p>
      {tabs.length > 1 ? (
        <div className="flex flex-wrap gap-1 px-2 pt-2" role="tablist" aria-label="Command groups">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${
                tab === item.id ? "bg-white text-black" : "text-neutral-300"
              }`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      <ul className="space-y-3 px-2 py-2">
        {visible.map((command) => (
          <li key={command.name} className="space-y-2">
            <p className="text-sm text-white">{command.label}</p>
            {command.description ? (
              <p className="text-xs text-neutral-400">{command.description}</p>
            ) : null}
            {command.inputs.map((field) => (
              <CommandFieldControl
                key={field.id}
                commandName={command.name}
                field={field}
                disabled={busy === command.name}
                value={values[command.name]?.[field.id]}
                onChange={(next) =>
                  setValues((prev) => ({
                    ...prev,
                    [command.name]: { ...prev[command.name], [field.id]: next },
                  }))
                }
              />
            ))}
            <button
              type="button"
              data-command-run={command.name}
              aria-label={`Run ${command.label}`}
              disabled={!commandBridge || busy === command.name}
              className="inline-flex h-8 items-center bg-white px-3 text-xs font-medium text-black disabled:opacity-40"
              onClick={() => void run(command)}
            >
              {command.inputs.length ? "Run" : "Run"}
            </button>
          </li>
        ))}
      </ul>
      <CommandOutputLog entries={log} />
      <p className="px-2 pb-2 text-[11px] leading-relaxed text-neutral-500">
        {preview
          ? "Preview only. These runs are not stored on a student trace."
          : COMMAND_PRIVACY_SENTENCE}
      </p>
    </section>
  );
}
