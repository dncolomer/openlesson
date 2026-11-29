import { Metadata } from "next";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: "https://uncertain.systems/pricing",
});

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Uncertain Systems is open source and runs on your own stack by default. Use the Proof-of-Work Embeddings API or deploy it on-prem, or choose optional managed hosting.",
  keywords: [
    "open source verification",
    "on-prem deployment",
    "proof of work embeddings API",
    "managed hosting",
  ],
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
  alternates: {
    canonical: "https://uncertain.systems/pricing",
  },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
