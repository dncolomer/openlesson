import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export default async function LtiLayout({ children }: { children: React.ReactNode }) {
  const session = await readLtiLaunchSession();
  return <LtiThemeShell theme={session?.theme}>{children}</LtiThemeShell>;
}
