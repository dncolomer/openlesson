"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { HostedAppearanceToggle } from "@/components/hosted-appearance-shell";
import { IleStartLoading } from "@/components/session-view/session-start-loading";
import { SessionConsoleMarks, SessionConsoleScan } from "@/components/session-view/session-console-marks";
import { useI18n } from "@/lib/i18n";
import { sessionSidebarStyleCssVars } from "@/lib/session-sidebar-style";
import { useSessionSidebarStyle } from "@/lib/use-session-sidebar-style";
import { cn } from "@/lib/utils";

/**
 * Full-page wait shared by every session start, save, and route fallback.
 * Plain light or dark screen with rotating quotes. No stills, no org logo.
 */
export function SessionPageLoading({
  message,
  children,
  className,
  style,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  message?: string;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const sidebarStyle = useSessionSidebarStyle();
  const styleVars = sessionSidebarStyleCssVars(sidebarStyle);
  return (
    <div
      data-session-page-loading=""
      data-hosted-loading=""
      data-console-frame=""
      {...rest}
      style={
        {
          ...styleVars,
          backgroundColor: sidebarStyle.tokens.background,
          borderColor: sidebarStyle.tokens.border,
          color: sidebarStyle.tokens.text,
          ...style,
        } as CSSProperties
      }
      className={cn(
        "relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden border",
        className,
      )}
    >
      <SessionConsoleScan />
      <SessionConsoleMarks />
      <HostedAppearanceToggle className="hosted-appearance-toggle hosted-appearance-dock" />
      <div className="relative z-[2] flex min-h-0 w-full flex-1 flex-col items-center justify-center px-6 py-10">
        {children ?? <IleStartLoading t={t} statusLabel={message} />}
      </div>
    </div>
  );
}
