"use client";

import type { ReactNode } from "react";
import { AudienceProvider } from "@/components/audience/audience-provider";
import { HostedAppearanceShell } from "@/components/hosted-appearance-shell";
import { LaunchReturnProvider } from "@/components/launch/launch-return-button";
import type { ProductAudience } from "@/lib/audience/terminology";
import { parseProductAudience } from "@/lib/audience/terminology";
import type { LtiColorScheme } from "@/lib/lti/theme";

/**
 * Hosted screens follow the person's light/dark choice (system default).
 * `theme` from an LMS launch is accepted and ignored.
 * Audience labels from signed or LTI launches stay on the shell.
 */
export function LtiThemeShell({
  theme: _theme,
  audience,
  returnUrl,
  returnLabel,
  children,
}: {
  theme?: LtiColorScheme | null;
  audience?: ProductAudience | null;
  returnUrl?: string | null;
  returnLabel?: string | null;
  children?: ReactNode;
}) {
  const resolvedAudience = parseProductAudience(audience);
  return (
    <HostedAppearanceShell audience={resolvedAudience}>
      <AudienceProvider audience={resolvedAudience}>
        <LaunchReturnProvider returnUrl={returnUrl} returnLabel={returnLabel}>
          {children}
        </LaunchReturnProvider>
      </AudienceProvider>
    </HostedAppearanceShell>
  );
}
