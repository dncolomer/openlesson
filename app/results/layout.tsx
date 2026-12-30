import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { launchReturnFromSession } from "@/lib/signed-launch/partner-return";

export default async function ResultsLayout({ children }: { children: React.ReactNode }) {
  const session = await readLtiLaunchSession();
  const partnerReturn = launchReturnFromSession(session);
  return (
    <LtiThemeShell
      theme={session?.theme}
      audience={audienceFromSession(session)}
      returnUrl={partnerReturn?.url}
      returnLabel={partnerReturn?.label}
    >
      {children}
    </LtiThemeShell>
  );
}
