import type { Metadata } from "next";
import { DemoWorkCanvas } from "@/components/demo/demo-work-canvas";

export const metadata: Metadata = {
  title: {
    absolute: "Canvas demo · Uncertain Systems",
  },
};

export default function DemoWorkPage() {
  return <DemoWorkCanvas />;
}
