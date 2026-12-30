"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  launchReturnButtonLabel,
  navigateToLaunchReturn,
  type LaunchReturnTarget,
} from "@/lib/signed-launch/partner-return";

const LEAVE_CONFIRM =
  "Leave this activity? Your work will not be marked complete.";
const SAVE_FAILED_CONFIRM = "Could not save. Leave anyway?";

export type LaunchReturnLeaveMode = "leave" | "confirm" | "save";

const LaunchReturnContext = createContext<LaunchReturnTarget | null>(null);

function targetFromProps(
  returnUrl?: string | null,
  returnLabel?: string | null,
): LaunchReturnTarget | null {
  const url = String(returnUrl || "").trim();
  if (!url) return null;
  const label = String(returnLabel || "").trim();
  return { url, label: label || null };
}

async function loadLaunchReturn(): Promise<LaunchReturnTarget | null> {
  try {
    const response = await fetch("/api/lti/me", { credentials: "same-origin" });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      returnUrl?: unknown;
      returnLabel?: unknown;
    };
    return targetFromProps(
      typeof payload.returnUrl === "string" ? payload.returnUrl : "",
      typeof payload.returnLabel === "string" ? payload.returnLabel : "",
    );
  } catch {
    return null;
  }
}

export function LaunchReturnProvider({
  returnUrl,
  returnLabel,
  children,
}: {
  returnUrl?: string | null;
  returnLabel?: string | null;
  children?: ReactNode;
}) {
  const value = useMemo(
    () => targetFromProps(returnUrl, returnLabel),
    [returnUrl, returnLabel],
  );
  return <LaunchReturnContext.Provider value={value}>{children}</LaunchReturnContext.Provider>;
}

export function LaunchReturnButton({
  returnUrl,
  returnLabel,
  className,
  mode = "leave",
  onSave,
}: {
  returnUrl?: string | null;
  returnLabel?: string | null;
  className?: string;
  mode?: LaunchReturnLeaveMode;
  onSave?: () => boolean | Promise<boolean>;
}) {
  const fromContext = useContext(LaunchReturnContext);
  const fromProps = targetFromProps(returnUrl, returnLabel);
  const [fetched, setFetched] = useState<LaunchReturnTarget | null>(null);
  const [busy, setBusy] = useState(false);
  const target = fromProps || fromContext || fetched;

  useEffect(() => {
    if (fromProps || fromContext) return;
    let cancelled = false;
    void loadLaunchReturn().then((next) => {
      if (!cancelled) setFetched(next);
    });
    return () => {
      cancelled = true;
    };
  }, [fromContext, fromProps]);

  const leave = useCallback(async () => {
    if (!target?.url || busy) return;
    setBusy(true);
    try {
      if (mode === "save" && onSave) {
        try {
          const saved = await onSave();
          if (!saved && !window.confirm(SAVE_FAILED_CONFIRM)) return;
        } catch {
          if (!window.confirm(SAVE_FAILED_CONFIRM)) return;
        }
      } else if (mode === "confirm") {
        if (!window.confirm(LEAVE_CONFIRM)) return;
      }
      navigateToLaunchReturn(target.url);
    } finally {
      setBusy(false);
    }
  }, [busy, mode, onSave, target]);

  if (!target?.url) return null;
  const label = launchReturnButtonLabel(target.label);

  return (
    <button
      type="button"
      className={className}
      data-launch-return=""
      data-launch-return-label={label}
      disabled={busy}
      onClick={() => void leave()}
    >
      {busy ? "Leaving…" : label}
    </button>
  );
}
