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
  HOSTED_APPEARANCE_STORAGE_KEY,
  applyHostedAppearanceToDocument,
  hostedAppearanceSidebarStyle,
  parseHostedAppearance,
  readDocumentHostedAppearance,
  readStoredHostedAppearance,
  resolveHostedAppearance,
  systemPrefersDark,
  writeStoredHostedAppearance,
  type HostedAppearance,
} from "@/lib/hosted-appearance";
import type { ProductAudience } from "@/lib/audience/terminology";
import { sessionSidebarStyleCssVars, type SessionSidebarStyle } from "@/lib/session-sidebar-style";

type HostedAppearanceContextValue = {
  appearance: HostedAppearance;
  setAppearance: (next: HostedAppearance) => void;
  style: SessionSidebarStyle;
};

const HostedAppearanceContext = createContext<HostedAppearanceContextValue | null>(null);

function readBootAppearance(): HostedAppearance | null {
  return (
    readDocumentHostedAppearance() ||
    parseHostedAppearance(readStoredHostedAppearance()) ||
    null
  );
}

export function HostedAppearanceShell({
  children,
  className,
  audience,
}: {
  children?: ReactNode;
  className?: string;
  audience?: ProductAudience | null;
}) {
  const nested = useContext(HostedAppearanceContext);
  const [appearance, setAppearanceState] = useState<HostedAppearance | null>(readBootAppearance);

  useEffect(() => {
    const resolved = resolveHostedAppearance({
      stored: readStoredHostedAppearance(),
      prefersDark: systemPrefersDark(),
    });
    setAppearanceState(resolved);
    applyHostedAppearanceToDocument(resolved);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (parseHostedAppearance(readStoredHostedAppearance())) return;
      const next = media.matches ? "dark" : "light";
      setAppearanceState(next);
      applyHostedAppearanceToDocument(next);
    };
    media.addEventListener("change", onChange);
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== HOSTED_APPEARANCE_STORAGE_KEY) return;
      const next = resolveHostedAppearance({
        stored: event.newValue,
        prefersDark: media.matches,
      });
      setAppearanceState(next);
      applyHostedAppearanceToDocument(next);
    };
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setAppearance = useCallback((next: HostedAppearance) => {
    writeStoredHostedAppearance(next);
    applyHostedAppearanceToDocument(next);
    setAppearanceState(next);
  }, []);

  const resolved = appearance ?? readBootAppearance() ?? "dark";
  const style = useMemo(() => hostedAppearanceSidebarStyle(resolved), [resolved]);
  const value = useMemo(
    () => ({ appearance: resolved, setAppearance, style }),
    [resolved, setAppearance, style],
  );

  if (nested) return <>{children}</>;

  return (
    <HostedAppearanceContext.Provider value={value}>
      <div
        data-lti-shell=""
        data-audience={audience ?? undefined}
        data-hosted-appearance={resolved}
        data-lti-theme={resolved}
        style={{
          colorScheme: resolved,
          ...sessionSidebarStyleCssVars(style),
        }}
        className={className}
      >
        {children}
        <HostedAppearanceToggle className="hosted-appearance-toggle hosted-appearance-dock" />
      </div>
    </HostedAppearanceContext.Provider>
  );
}

export function useHostedAppearance(): HostedAppearanceContextValue {
  const ctx = useContext(HostedAppearanceContext);
  if (ctx) return ctx;
  const fallback = hostedAppearanceSidebarStyle("dark");
  return {
    appearance: "dark",
    setAppearance: () => {},
    style: fallback,
  };
}

export function HostedAppearanceToggle({
  className,
  inline = false,
}: {
  className?: string;
  inline?: boolean;
}) {
  const { appearance, setAppearance } = useHostedAppearance();
  return (
    <div
      className={className}
      role="group"
      aria-label="Appearance"
      data-hosted-appearance-toggle=""
      data-hosted-appearance-toggle-inline={inline ? "" : undefined}
    >
      <button
        type="button"
        data-hosted-appearance-option="light"
        aria-pressed={appearance === "light"}
        onClick={() => setAppearance("light")}
      >
        Light
      </button>
      <button
        type="button"
        data-hosted-appearance-option="dark"
        aria-pressed={appearance === "dark"}
        onClick={() => setAppearance("dark")}
      >
        Dark
      </button>
    </div>
  );
}
