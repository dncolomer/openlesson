import type { Metadata } from "next";
import { presentCanvasDemoReadings } from "@/lib/demo/canvas-demo";
import { CanvasDemoClient } from "./canvas-demo-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Three readings · Canvas demo · Uncertain Systems",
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
  const model = presentCanvasDemoReadings();
  return <CanvasDemoClient model={model} />;
}
