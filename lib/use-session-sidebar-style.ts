"use client";

import {
  createContext,
  createElement,
  useContext,
  type ReactNode,
} from "react";
import { useHostedAppearance } from "@/components/hosted-appearance-shell";
import { hostedAppearanceSidebarStyle } from "@/lib/hosted-appearance";
import type { SessionSidebarStyle } from "@/lib/session-sidebar-style";

const SessionSidebarStyleContext = createContext<SessionSidebarStyle | null>(null);

export function SessionSidebarStyleOverride({
  style,
  children,
}: {
  style: SessionSidebarStyle | null | undefined;
  children: ReactNode;
}) {
  return createElement(
    SessionSidebarStyleContext.Provider,
    { value: style ?? null },
    children,
  );
}

export function useSessionSidebarStyle(): SessionSidebarStyle {
  const override = useContext(SessionSidebarStyleContext);
  const hosted = useHostedAppearance();
  if (override) return { ...override, backgroundImage: null };
  return hosted.style ?? hostedAppearanceSidebarStyle("dark");
}
