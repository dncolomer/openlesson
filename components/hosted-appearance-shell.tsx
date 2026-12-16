"use client";

import { Moon, Sun } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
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
  const [appearance, setAppearanceState] = useState<HostedAppearance | null>(
    () => readDocumentHostedAppearance(),
  );

  useLayoutEffect(() => {
    const stored = readStoredHostedAppearance();
    const resolved = resolveHostedAppearance({
      stored,
      prefersDark: systemPrefersDark(),
    });
    setAppearanceState(resolved);
    applyHostedAppearanceToDocument(resolved);
    if (parseHostedAppearance(stored)) writeStoredHostedAppearance(resolved);
  }, []);

  useEffect(() => {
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

  const resolved = appearance ?? readDocumentHostedAppearance() ?? "dark";
  const style = useMemo(() => hostedAppearanceSidebarStyle(resolved), [resolved]);
  const value = useMemo(
    () => ({ appearance: resolved, setAppearance, style }),
    [resolved, setAppearance, style],
  );

  if (nested) return <>{children}</>;

  return (
    <HostedAppearanceContext.Provider value={value}>
      <div
        suppressHydrationWarning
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
  const appearance = readDocumentHostedAppearance() ?? "dark";
  const fallback = hostedAppearanceSidebarStyle(appearance);
  return {
    appearance,
    setAppearance: () => {},
    style: fallback,
  };
}

export function HostedAppearanceToggle({
  className,
  inline = false,
  compact = false,
}: {
  className?: string;
  inline?: boolean;
  compact?: boolean;
}) {
  const { appearance, setAppearance } = useHostedAppearance();
  return (
    <div
      className={className}
      role="group"
      aria-label="Appearance"
      data-hosted-appearance-toggle=""
      data-hosted-appearance-toggle-compact={compact ? "" : undefined}
      data-hosted-appearance-toggle-inline={inline ? "" : undefined}
    >
      <button
        type="button"
        data-hosted-appearance-option="light"
        aria-label="Light"
        aria-pressed={appearance === "light"}
        onClick={() => setAppearance("light")}
      >
        {compact ? <Sun className="size-3.5" strokeWidth={2} aria-hidden /> : "Light"}
      </button>
      <button
        type="button"
        data-hosted-appearance-option="dark"
        aria-label="Dark"
        aria-pressed={appearance === "dark"}
        onClick={() => setAppearance("dark")}
      >
        {compact ? <Moon className="size-3.5" strokeWidth={2} aria-hidden /> : "Dark"}
      </button>
    </div>
  );
}
