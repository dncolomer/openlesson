"use client";

import type { ReactNode } from "react";
import { AudienceProvider } from "@/components/audience/audience-provider";
import type { ProductAudience } from "@/lib/audience/terminology";
import { parseProductAudience } from "@/lib/audience/terminology";
import type { LtiColorScheme } from "@/lib/lti/theme";

export function LtiThemeShell({
  theme,
  audience,
  children,
}: {
  theme?: LtiColorScheme | null;
  audience?: ProductAudience | null;
  children?: ReactNode;
}) {
  const resolved = theme === "light" || theme === "dark" ? theme : undefined;
  const resolvedAudience = parseProductAudience(audience);
  return (
    <div
      data-lti-shell=""
      data-audience={resolvedAudience}
      {...(resolved ? { "data-lti-theme": resolved } : {})}
      style={resolved ? { colorScheme: resolved } : undefined}
    >
      <AudienceProvider audience={resolvedAudience}>{children}</AudienceProvider>
    </div>
  );
}
