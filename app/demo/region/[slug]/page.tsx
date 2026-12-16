import { redirect } from "next/navigation";

/** Knowledge-region demo is retired. Old links open the class-view demo. */
export default function PublicDemoRegionPage() {
  redirect("/demo/canvas");
}
