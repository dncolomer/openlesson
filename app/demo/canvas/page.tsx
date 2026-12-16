import type { Metadata } from "next";
import { LmsJourneyDemo } from "@/components/demo/lms-journey-demo";
import { demoJourneyTree, presentDemoJourneyReadings } from "@/lib/demo/lms-journey";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Canvas LMS demo · Uncertain Systems",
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

export default function CanvasDemoPage() {
  const readings = presentDemoJourneyReadings({ lms: "canvas" });
  return <LmsJourneyDemo lms="canvas" readings={readings} tree={demoJourneyTree()} />;
}
