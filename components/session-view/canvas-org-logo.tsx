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
      className="flex w-full min-w-0 shrink-0 flex-col gap-1 border-b px-2 py-1.5"
      style={{
        borderColor: "var(--session-sidebar-border, rgba(255,255,255,0.10))",
        backgroundColor: "var(--session-sidebar-bg, #111113)",
        color: "var(--session-sidebar-text, #e4e4e7)",
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          data-canvas-org-logo=""
          className="h-7 w-full max-h-7 object-contain object-left"
        />
      ) : null}
      <div className="flex min-h-7 w-full min-w-0 items-center justify-between gap-1">
        <div className="min-w-0 flex-1 overflow-hidden">{timer}</div>
        <HostedAppearanceToggle className="hosted-appearance-toggle shrink-0" />
      </div>
    </div>
  );
}
