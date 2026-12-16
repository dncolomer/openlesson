import { Metadata } from "next";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: "https://uncertain.systems/docs/proof-of-work-api",
});

export const metadata: Metadata = {
  title: "Proof-of-Work API Specification - Uncertain Systems",
  description: "Protocol API and Knowledge Regions API for Uncertain Systems: create protocols, prepare simulated data, and read three product readings.",
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
  robots: {
    index: true,
    follow: true,
  },
};

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
