import type { Metadata } from "next";
import { LmsJourneyDemo } from "@/components/demo/lms-journey-demo";
import { presentHostedResultsDemoGroup } from "@/lib/demo/hosted-results-demo";
import { demoJourneyTree, presentDemoJourneyReadings } from "@/lib/demo/lms-journey";

export const metadata: Metadata = {
  title: {
    absolute: "Moodle demo · Uncertain Systems",
  },
};

export default function MoodleDemoPage() {
  const readings = presentDemoJourneyReadings({ lms: "moodle" });
  return (
    <LmsJourneyDemo
      lms="moodle"
      readings={readings}
      tree={demoJourneyTree()}
      resultsModel={presentHostedResultsDemoGroup("lti")}
    />
  );
}
