"use client";

import { createContext, useContext, type ReactNode } from "react";
import { HostedAppearanceToggle } from "@/components/hosted-appearance-shell";

const OrgLogoContext = createContext<string | null>(null);

export function OrgLogoProvider({
  logoUrl,
  children,
}: {
  logoUrl?: string | null;
  children: ReactNode;
}) {
  return (
    <OrgLogoContext.Provider value={String(logoUrl || "").trim() || null}>
      {children}
    </OrgLogoContext.Provider>
  );
}

export function useOrgLogoUrl(): string | null {
  return useContext(OrgLogoContext);
}

export function CanvasOrgLogoBar({
  logoUrl,
  timer,
}: {
  logoUrl?: string | null;
  timer?: ReactNode;
}) {
  const fromContext = useOrgLogoUrl();
  const src = String(logoUrl || fromContext || "").trim();
  return (
    <div
      data-canvas-org-logo-bar=""
      className="flex h-14 w-full min-w-0 shrink-0 items-center justify-between gap-3 border-b px-3"
      style={{
        borderColor: "var(--session-sidebar-border, rgba(255,255,255,0.10))",
        backgroundColor: "var(--session-sidebar-bg, #111113)",
        color: "var(--session-sidebar-text, #e4e4e7)",
      }}
    >
      <div className="flex min-w-0 items-center gap-3">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            data-canvas-org-logo=""
            className="h-8 w-auto max-w-[10rem] object-contain object-left"
          />
        ) : (
          <span
            data-canvas-org-logo-empty=""
            className="font-mono text-[10px] uppercase tracking-[0.16em]"
            style={{ color: "var(--session-sidebar-muted, #a1a1aa)" }}
          >
            Canvas
          </span>
        )}
        {timer}
      </div>
      <HostedAppearanceToggle className="hosted-appearance-toggle shrink-0" />
    </div>
  );
}
