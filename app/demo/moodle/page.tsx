import type { Metadata } from "next";
import { LmsJourneyDemo } from "@/components/demo/lms-journey-demo";
import { demoJourneyTree, presentDemoJourneyReadings } from "@/lib/demo/lms-journey";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Moodle demo · Uncertain Systems",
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

export default function MoodleDemoPage() {
  const readings = presentDemoJourneyReadings({ lms: "moodle" });
  return <LmsJourneyDemo lms="moodle" readings={readings} tree={demoJourneyTree()} />;
}
