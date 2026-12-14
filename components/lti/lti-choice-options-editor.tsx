"use client";

import {
  LTI_BTN_SECONDARY,
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";
import {
  emptyStudentChoiceOptions,
  studentChoiceIssues,
  type StudentChoiceOption,
} from "@/lib/lti/student-tools";

function nextOptionId(options: readonly StudentChoiceOption[]): string {
  const used = new Set(options.map((row) => row.id));
  let n = options.length + 1;
  while (used.has(`opt${n}`)) n += 1;
  return `opt${n}`;
}

export function LtiChoiceOptionsEditor({
  options,
  onChange,
}: {
  options: readonly StudentChoiceOption[];
  onChange: (next: StudentChoiceOption[]) => void;
}) {
  const rows = options.length >= 2 ? options : emptyStudentChoiceOptions();
  const issues = studentChoiceIssues(rows);

  function update(index: number, patch: Partial<StudentChoiceOption>) {
    onChange(
      rows.map((row, i) => {
        if (i !== index) {
          if (patch.correct) return { ...row, correct: false };
          return row;
        }
        return { ...row, ...patch };
      }),
    );
  }

  function move(index: number, delta: number) {
    const next = [...rows];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [row] = next.splice(index, 1);
    if (!row) return;
    next.splice(target, 0, row);
    onChange(next);
  }

  return (
    <div
      className="mt-3 border border-[var(--lti-border)] bg-[var(--lti-input-bg)] p-3"
      data-lti-choice-options=""
    >
      <p className={LTI_LABEL}>Choices</p>
      <p className={LTI_HINT}>
        Add at least two options. You can mark one as the intended answer.
      </p>
      <ul className="mt-3 space-y-2">
        {rows.map((row, index) => (
          <li
            key={row.id}
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
            data-lti-choice-option={row.id}
          >
            <input
              className={`${LTI_FIELD} mt-0 min-w-0 flex-1`}
              value={row.label}
              onChange={(event) => update(index, { label: event.target.value })}
              placeholder={`Option ${index + 1}`}
              maxLength={120}
              aria-label={`Choice ${index + 1}`}
              data-lti-choice-option-label=""
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-[var(--lti-muted)]">
                <input
                  type="radio"
                  name="lti-choice-correct"
                  checked={Boolean(row.correct)}
                  onChange={() => update(index, { correct: true })}
                  data-lti-choice-correct=""
                />
                Intended
              </label>
              <button
                type="button"
                className={LTI_BTN_SECONDARY}
                disabled={index === 0}
                onClick={() => move(index, -1)}
                data-lti-choice-move="up"
              >
                Up
              </button>
              <button
                type="button"
                className={LTI_BTN_SECONDARY}
                disabled={index === rows.length - 1}
                onClick={() => move(index, 1)}
                data-lti-choice-move="down"
              >
                Down
              </button>
              <button
                type="button"
                className={LTI_BTN_SECONDARY}
                disabled={rows.length <= 2}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
                data-lti-choice-remove=""
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={`${LTI_BTN_SECONDARY} mt-3`}
        onClick={() => onChange([...rows, { id: nextOptionId(rows), label: "" }])}
        data-lti-choice-add=""
      >
        Add option
      </button>
      {issues.length ? (
        <ul className="mt-2 space-y-1" data-lti-choice-issues="">
          {issues.map((issue) => (
            <li key={issue} className="text-sm text-[var(--lti-danger)]">
              {issue}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
