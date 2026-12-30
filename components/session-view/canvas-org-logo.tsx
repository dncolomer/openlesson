"use client";

import { createContext, useContext, type ReactNode } from "react";
import { HostedAppearanceToggle } from "@/components/hosted-appearance-shell";
import { LaunchReturnButton } from "@/components/launch/launch-return-button";
import { BRAND_LOGO_PATH, BRAND_NAME } from "@/lib/brand";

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

export function resolveCanvasOrgLogoSrc(logoUrl?: string | null): {
  src: string;
  isDefault: boolean;
} {
  const custom = String(logoUrl || "").trim();
  if (custom) return { src: custom, isDefault: false };
  return { src: BRAND_LOGO_PATH, isDefault: true };
}

export function CanvasOrgLogoBar({
  logoUrl,
  timer,
}: {
  logoUrl?: string | null;
  timer?: ReactNode;
}) {
  const fromContext = useOrgLogoUrl();
  const { src, isDefault } = resolveCanvasOrgLogoSrc(logoUrl || fromContext);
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
      <div className="flex min-h-7 w-full min-w-0 items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={isDefault ? BRAND_NAME : ""}
          data-canvas-org-logo=""
          data-canvas-default-logo={isDefault ? "" : undefined}
          className={
            isDefault
              ? "h-7 w-7 shrink-0 object-contain"
              : "h-7 w-auto max-w-[4.5rem] shrink-0 object-contain object-left"
          }
        />
        <div
          className="min-w-0 flex-1"
          data-canvas-org-logo-counter=""
        >
          {timer}
        </div>
        <LaunchReturnButton
          mode="confirm"
          className="hosted-appearance-toggle shrink-0 inline-flex h-7 items-center px-2 text-xs font-medium"
        />
        <HostedAppearanceToggle
          compact
          className="hosted-appearance-toggle shrink-0"
        />
      </div>
    </div>
  );
}
