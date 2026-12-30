"use client";

import { KeyboardEvent, useState } from "react";
import { AE_HINT } from "@/components/activity-editor/authoring-chrome";

export function TagChips({
  tags,
  suggestions,
  onChange,
}: {
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
}) {
  const [value, setValue] = useState("");

  function add(raw: string) {
    const tag = raw.trim().toLowerCase();
    if (!tag) return;
    if (tags.includes(tag)) {
      setValue("");
      return;
    }
    onChange([...tags, tag]);
    setValue("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(value);
    }
    if (event.key === "Backspace" && !value && tags.length) {
      onChange(tags.slice(0, -1));
    }
  }

  return (
    <div data-activity-tags="">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            className="border border-[var(--kr-border)] px-2 py-0.5 text-xs"
            onClick={() => onChange(tags.filter((item) => item !== tag))}
          >
            {tag} ×
          </button>
        ))}
        <input
          className="min-w-[8rem] flex-1 border-0 bg-transparent text-sm outline-none"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => add(value)}
          placeholder="Add a tag"
          aria-label="Add a tag"
        />
      </div>
      {suggestions.length ? (
        <p className={`${AE_HINT} mt-2`}>
          Available:{" "}
          {suggestions.slice(0, 12).map((tag) => (
            <button
              key={tag}
              type="button"
              className="mr-2 underline"
              onClick={() => add(tag)}
            >
              {tag}
            </button>
          ))}
        </p>
      ) : null}
    </div>
  );
}
