import { redirect } from "next/navigation";

/** Knowledge-region LTI screens are retired. Old links open Add activity. */
export default function RetiredLtiRegionPage() {
  redirect("/lti/deep-link");
}
