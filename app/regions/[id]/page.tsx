import { redirect } from "next/navigation";

/** Knowledge-region screens are retired. Old links open the public site. */
export default function RetiredRegionPage() {
  redirect("/");
}
