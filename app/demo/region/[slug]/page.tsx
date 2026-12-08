import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KnowledgeRegionPage } from "@/components/product-flow/knowledge-region-page";
import {
  loadPublicRegionDetails,
  publicRegionIdForSlug,
} from "@/lib/demo/public-region";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Uncertain Systems — knowledge region",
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

export default async function PublicDemoRegionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const regionId = publicRegionIdForSlug(slug);
  if (!regionId) notFound();
  const details = await loadPublicRegionDetails(regionId, slug);
  if (!details) notFound();
  return (
    <KnowledgeRegionPage
      regionId={regionId}
      chrome="standalone"
      initialDetails={details}
    />
  );
}
