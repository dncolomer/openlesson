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
  hostedAppearanceSidebarStyle,
  parseHostedAppearance,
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
  const [appearance, setAppearanceState] = useState<HostedAppearance | null>(null);

  useEffect(() => {
    const resolved = resolveHostedAppearance({
      stored: readStoredHostedAppearance(),
      prefersDark: systemPrefersDark(),
    });
    setAppearanceState(resolved);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (parseHostedAppearance(readStoredHostedAppearance())) return;
      setAppearanceState(media.matches ? "dark" : "light");
    };
    media.addEventListener("change", onChange);
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== HOSTED_APPEARANCE_STORAGE_KEY) return;
      setAppearanceState(
        resolveHostedAppearance({
          stored: event.newValue,
          prefersDark: media.matches,
        }),
      );
    };
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setAppearance = useCallback((next: HostedAppearance) => {
    writeStoredHostedAppearance(next);
    setAppearanceState(next);
  }, []);

  const resolved = appearance ?? "dark";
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
        data-hosted-appearance={appearance ?? undefined}
        data-lti-theme={appearance ?? undefined}
        style={{
          ...(appearance ? { colorScheme: appearance } : {}),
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
}: {
  className?: string;
}) {
  const { appearance, setAppearance } = useHostedAppearance();
  return (
    <div
      className={className}
      role="group"
      aria-label="Appearance"
      data-hosted-appearance-toggle=""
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
