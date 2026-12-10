import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KnowledgeRegionPage } from "@/components/product-flow/knowledge-region-page";
import {
  loadPublicRegionDetails,
  publicRegionIdForSlug,
} from "@/lib/demo/public-region";
import { parseDemoTab } from "@/lib/demo/region-analytics";
import { parseRegionDemoTheme } from "@/lib/demo/region-theme";
import {
  parseKnowledgeRegionFigureProjection,
  parseKnowledgeRegionFigureSpace,
  parseKnowledgeRegionFigureTrack,
} from "@/lib/regions/knowledge-region-figure";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "University of Rookmere · Class overview — Uncertain Systems",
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

function firstQueryValue(value: string | string[] | undefined): string | null {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return null;
}

export default async function PublicDemoRegionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const regionId = publicRegionIdForSlug(slug);
  if (!regionId) notFound();
  const details = await loadPublicRegionDetails(regionId, slug);
  if (!details) notFound();
  const query = searchParams ? await searchParams : {};
  const themeParam = firstQueryValue(query.theme);
  const viewParam = firstQueryValue(query.view);
  const spaceParam = firstQueryValue(query.space);
  const trackParam = firstQueryValue(query.track);
  const projectionParam = firstQueryValue(query.projection);
  const identityParam = firstQueryValue(query.identity);
  const initialSpace = spaceParam ? parseKnowledgeRegionFigureSpace(spaceParam) : null;
  const initialTrack = trackParam ? parseKnowledgeRegionFigureTrack(trackParam) : null;
  const initialView = parseDemoTab({
    view: viewParam,
    space: initialSpace,
    track: initialTrack,
    identity: identityParam,
    hasClassDrift: Boolean(details.classDrift),
  });
  return (
    <KnowledgeRegionPage
      regionId={regionId}
      chrome="standalone"
      initialDetails={details}
      initialTheme={parseRegionDemoTheme(themeParam)}
      initialView={initialView}
      initialSpace={initialSpace}
      initialTrack={initialTrack}
      initialProjection={
        projectionParam ? parseKnowledgeRegionFigureProjection(projectionParam) : null
      }
      initialIdentity={identityParam}
    />
  );
}
