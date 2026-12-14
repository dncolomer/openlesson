import type { CommandDef, CommandTraceRecord, ProblemCommandsConfig } from "@/lib/extended-commands/types";
import { findCommandDef, labeledCommandInputs } from "@/lib/extended-commands/parse";

export type CommandReviewRow = {
  seq: number;
  invocation_id: string;
  participant_id: string;
  actor_label: string;
  command: string;
  command_label: string;
  status: CommandTraceRecord["status"];
  server_time: string;
  duration_ms: number;
  inputs: { id: string; label: string; unit?: string; value: unknown }[];
  output: unknown;
};

export function commandReviewRows(
  records: readonly CommandTraceRecord[],
  config: ProblemCommandsConfig | null,
): CommandReviewRow[] {
  return [...records]
    .sort((a, b) => a.seq - b.seq)
    .map((record) => {
      const def = findCommandDef(config, record.command);
      return {
        seq: record.seq,
        invocation_id: record.trace_id,
        participant_id: record.participant_id,
        actor_label: record.actor.label || record.actor.id,
        command: record.command,
        command_label: def?.label || record.command,
        status: record.status,
        server_time: record.server_time,
        duration_ms: record.duration_ms,
        inputs: def ? labeledCommandInputs(def, record.inputs) : Object.entries(record.inputs).map(([id, value]) => ({
          id,
          label: id,
          value,
        })),
        output: record.output,
      };
    });
}

export function commandCohortTable(rows: readonly CommandReviewRow[]): {
  participant_id: string;
  runs: number;
  last_command: string;
  last_time: string;
}[] {
  const by = new Map<string, CommandReviewRow[]>();
  for (const row of rows) {
    const list = by.get(row.participant_id) ?? [];
    list.push(row);
    by.set(row.participant_id, list);
  }
  return [...by.entries()].map(([participant_id, list]) => {
    const last = list[list.length - 1]!;
    return {
      participant_id,
      runs: list.length,
      last_command: last.command_label,
      last_time: last.server_time,
    };
  });
}

export function commandReviewCsv(rows: readonly CommandReviewRow[]): string {
  const header = [
    "seq",
    "invocation_id",
    "participant_id",
    "command",
    "command_label",
    "status",
    "server_time",
    "duration_ms",
    "inputs",
    "output",
  ];
  const escape = (value: unknown) => {
    const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.seq,
        row.invocation_id,
        row.participant_id,
        row.command,
        row.command_label,
        row.status,
        row.server_time,
        row.duration_ms,
        escape(row.inputs),
        escape(row.output),
      ].join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

export function commandDefsByName(config: ProblemCommandsConfig | null): Map<string, CommandDef> {
  const map = new Map<string, CommandDef>();
  for (const command of config?.commands ?? []) map.set(command.name, command);
  return map;
}
