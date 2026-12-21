"use client";

import { useState } from "react";
import {
  LTI_BTN,
  LTI_BTN_SECONDARY,
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";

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

  return (
    <div className="space-y-2" data-activity-share={testId}>
      <p className={LTI_LABEL}>{label}</p>
      <p className={LTI_HINT}>{hint}</p>
      {multiline ? (
        <textarea
          className={`${LTI_FIELD} min-h-28 resize-y font-mono text-xs`}
          readOnly
          value={value}
        />
      ) : (
        <input className={`${LTI_FIELD} font-mono text-xs`} readOnly value={value} />
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={LTI_BTN} onClick={() => void copy()} data-copy="">
          {copied ? "Copied" : "Copy"}
        </button>
        {openHref ? (
          <a
            className={LTI_BTN_SECONDARY}
            href={openHref}
            target="_blank"
            rel="noreferrer"
            data-open=""
          >
            Open
          </a>
        ) : null}
      </div>
    </div>
  );
}
