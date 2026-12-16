import { redirect } from "next/navigation";

/** Knowledge-region create is retired. Old links open the public site. */
export default function CreateRegionPage() {
  redirect("/");
}
