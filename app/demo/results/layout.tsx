import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    absolute: "Group results demo · Uncertain Systems",
  },
};

export default function HostedResultsDemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
