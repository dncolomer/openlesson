"use client";

import { useState } from "react";
import {
  AE_BTN,
  AE_BTN_SECONDARY,
  AE_FIELD,
  AE_HINT,
  AE_LABEL,
} from "@/components/activity-editor/authoring-chrome";

export function CopyLinkRow({
  label,
  hint,
  value,
  openHref,
  multiline = false,
  testId,
}: {
  label: string;
  hint: string;
  value: string;
  openHref?: string;
  multiline?: boolean;
  testId: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const copyTestId = testId === "manage" ? "group" : testId;

  return (
    <div className="space-y-2" data-activity-share={testId} data-activity-created-link={copyTestId}>
      <p className={AE_LABEL}>{label}</p>
      <p className={AE_HINT}>{hint}</p>
      {multiline ? (
        <textarea
          className={`${AE_FIELD} min-h-28 resize-y font-mono text-xs`}
          readOnly
          value={value}
        />
      ) : (
        <input className={`${AE_FIELD} font-mono text-xs`} readOnly value={value} />
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={AE_BTN}
          onClick={() => void copy()}
          data-copy=""
          data-activity-created-copy={copyTestId}
        >
          {copied ? "Copied" : "Copy"}
        </button>
        {openHref ? (
          <a
            className={AE_BTN_SECONDARY}
            href={openHref}
            target="_blank"
            rel="noreferrer"
            data-open=""
            data-activity-created-open={copyTestId}
          >
            Open
          </a>
        ) : null}
      </div>
    </div>
  );
}
