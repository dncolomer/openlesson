"use client";

import {
  activityEditorLanguageNames,
  activityEditorLocales,
  coerceActivityEditorLocale,
  type ActivityEditorLocale,
} from "@/lib/activity-editor/languages";
import { AE_LABEL } from "@/components/activity-editor/authoring-chrome";

export function ActivityLanguageSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (locale: ActivityEditorLocale) => void;
}) {
  const current = coerceActivityEditorLocale(value);
  return (
    <div data-activity-language-select="">
      <p className={AE_LABEL}>Language</p>
      <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
        Default English. Change this if people should work in another language.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" data-activity-language-options="">
        {activityEditorLocales.map((locale) => {
          const on = current === locale;
          return (
            <button
              key={locale}
              type="button"
              className={`flex min-h-12 items-center justify-center border px-3 py-2 text-sm ${
                on
                  ? "border-[var(--kr-ink)] bg-[var(--kr-control-hover)] text-[var(--kr-ink)]"
                  : "border-[var(--kr-border)] bg-[var(--kr-control-bg)] text-[var(--kr-ink-secondary)]"
              }`}
              aria-pressed={on}
              data-activity-language={locale}
              onClick={() => onChange(locale)}
            >
              {activityEditorLanguageNames[locale]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
