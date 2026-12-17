import type { Metadata } from "next";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Demo · Uncertain Systems",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <LtiThemeShell audience="lti">{children}</LtiThemeShell>;
}
