import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export default async function ResultsLayout({ children }: { children: React.ReactNode }) {
  const session = await readLtiLaunchSession();
  return (
    <LtiThemeShell theme={session?.theme} audience={audienceFromSession(session)}>
      {children}
    </LtiThemeShell>
  );
}
