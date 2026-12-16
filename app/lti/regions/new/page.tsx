import { redirect } from "next/navigation";

/** Knowledge-region create is retired. Old links open Add activity. */
export default function LtiCreateKnowledgeRegionPage() {
  redirect("/lti/deep-link");
}
