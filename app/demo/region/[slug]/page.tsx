import { redirect } from "next/navigation";
import { PUBLIC_DEMO_HUB_PATH } from "@/lib/demo/demo-hub";

/** Knowledge-region demo is retired. Old links open the presentation hub. */
export default function PublicDemoRegionPage() {
  redirect(PUBLIC_DEMO_HUB_PATH);
}
