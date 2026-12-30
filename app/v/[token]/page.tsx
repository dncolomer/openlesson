import { VerificationFlowRunner } from "@/components/VerificationFlowRunner";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { parseProtocolLaunchIdentity } from "@/lib/protocols/verification-flow";

interface PageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function VerificationFlowPublicPage({ params, searchParams }: PageProps) {
  const { token } = await params;
  const query = await searchParams;
  const fromQuery = parseProtocolLaunchIdentity(query);
  const lti = Array.isArray(query.lti) ? query.lti[0] === "1" : query.lti === "1";
  const session = lti ? await readLtiLaunchSession() : null;
  const prepopulatedIdentity =
    fromQuery || (session ? String(session.studyCode || session.identity || "").trim() : "");
  return (
    <VerificationFlowRunner
      token={token}
      prepopulatedIdentity={prepopulatedIdentity}
      lti={lti}
      ltiTheme={session?.theme ?? null}
      returnUrl={session?.signedLaunch?.returnUrl || session?.returnUrl || null}
      returnLabel={session?.signedLaunch?.returnLabel || session?.returnLabel || null}
      audience={audienceFromSession(session)}
    />
  );
}
