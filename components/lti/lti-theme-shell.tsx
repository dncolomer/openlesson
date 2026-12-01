import type { ReactNode } from "react";
import type { LtiColorScheme } from "@/lib/lti/theme";

export function LtiThemeShell({
  theme,
  children,
}: {
  theme?: LtiColorScheme | null;
  children?: ReactNode;
}) {
  const resolved = theme === "light" || theme === "dark" ? theme : undefined;
  return (
    <div
      data-lti-shell=""
      {...(resolved ? { "data-lti-theme": resolved } : {})}
      style={resolved ? { colorScheme: resolved } : undefined}
    >
      {children}
    </div>
  );
}
