"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SessionLoadingLineInput } from "@/lib/session-loading-line";

export type SessionLoadingLineContextValue = SessionLoadingLineInput;

const SessionLoadingLineContext = createContext<SessionLoadingLineContextValue | null>(
  null,
);

export function SessionLoadingLineProvider({
  value,
  children,
}: {
  value: SessionLoadingLineContextValue;
  children: ReactNode;
}) {
  return (
    <SessionLoadingLineContext.Provider value={value}>
      {children}
    </SessionLoadingLineContext.Provider>
  );
}

export function useSessionLoadingLine(): SessionLoadingLineContextValue {
  return useContext(SessionLoadingLineContext) ?? {};
}
