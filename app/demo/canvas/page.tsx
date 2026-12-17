import { redirect } from "next/navigation";
import { PUBLIC_DEMO_HUB_PATH } from "@/lib/demo/demo-hub";

/** Retired Canvas LMS film page. Hub is /demo. */
export default function CanvasDemoRedirectPage() {
  redirect(PUBLIC_DEMO_HUB_PATH);
}
