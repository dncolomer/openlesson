"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent,
} from "react";
import { useRouter } from "next/navigation";
import { errorMessageFromBody } from "@/lib/api-error-envelope";
import {
  REGION_DEMO_THEME_STORAGE_KEY,
  regionFigurePalette,
  resolveInitialRegionDemoTheme,
  toggleRegionDemoTheme,
  type RegionDemoTheme,
} from "@/lib/demo/region-theme";
import { StudioMultiSelect } from "@/components/knowledge-region/RegionMultiSelect";
import { PublicRegionDemoDashboard } from "@/components/demo/public-region-demo-dashboard";
import { KnowledgeRegionClassDrift } from "@/components/product-flow/knowledge-region-class-drift";
import {
  parseDemoTab,
  type DemoTabId,
} from "@/lib/demo/region-analytics";
import { KnowledgeRegionInspect } from "@/components/product-flow/knowledge-region-inspect";
import { ProductSurface } from "@/components/product-flow/product-surface";
import {
  FLOW_DANGER_BTN,
  FLOW_FORM_INPUT,
  FLOW_FORM_LABEL,
  FLOW_FORM_TEXTAREA,
  FLOW_GHOST_BTN,
  FLOW_PRIMARY_BTN,
  PRODUCT_CREATE_SHELL,
  FlowFormCard,
  FlowFormHeader,
} from "@/components/product-flow/product-flow-form";
import { dashboardTabForProductSurface } from "@/lib/dashboard-nav";
import {
  knowledgeRegionRunPath,
  STUDIO_HUMAN_FILL,
  STUDIO_SIMULATED_FILL,
  buildDataStudioProjectionView,
  formatStudioHighDimDistance,
  inspectStudioEmbedding,
  mergeStudioInspectPow,
  studioEmbeddingVector,
  type DataStudioInspectPayload,
} from "@/lib/regions/knowledge-region-view";
import {
  knowledgeRegionFigureEase,
  knowledgeRegionFigureProjectionCoords,
  knowledgeRegionFigureScreenZFromJoint,
  KNOWLEDGE_REGION_FIGURE_PROJECTION_EASE,
  KNOWLEDGE_REGION_FIGURE_PROJECTION_OPTIONS,
  lerpKnowledgeRegionFigureCoords,
  parseKnowledgeRegionFigureProjection,
  type KnowledgeRegionFigureProjection,
} from "@/lib/regions/knowledge-region-figure-projection";
import {
  clampKnowledgeRegionFigurePan,
  clusterVisibleInKnowledgeRegion,
  diamondGlyphPoints,
  KNOWLEDGE_REGION_ANALYSIS_FILL,
  KNOWLEDGE_REGION_FIGURE_CAMERA_EASE,
  KNOWLEDGE_REGION_FIGURE_ZOOM_FIT,
  KNOWLEDGE_REGION_MAP_SIZE,
  knowledgeRegionFigureClientToMap,
  knowledgeRegionFigureHitRadius,
  knowledgeRegionFigureHitTest,
  knowledgeRegionFigureLerpCamera,
  knowledgeRegionFigurePointerIsClick,
  knowledgeRegionFigureTooltipOffset,
  knowledgeRegionFigureZoomFromWheel,
  knowledgeRegionFigureZoomToward,
  type KnowledgeRegionFigureCamera,
  knowledgeRegionAnalysisPointLabel,
  knowledgeRegionFigureMode,
  knowledgeRegionFigureSpace,
  knowledgeRegionFigureTrack,
  knowledgeRegionFigureFocusOnPoints,
  knowledgeRegionFigureLabelOffset,
  knowledgeRegionFigureLabelScale,
  knowledgeRegionFigureLabelTransform,
  knowledgeRegionFigureOverviewLabels,
  knowledgeRegionFigureShowDistanceLines,
  knowledgeRegionFigureShowSegmentLabel,
  knowledgeRegionFigureStepLabelOffset,
  knowledgeRegionFigureViewBox,
  knowledgeRegionFigureZoomIn,
  knowledgeRegionFigureZoomOut,
  knowledgeRegionIdentityKey,
  knowledgeRegionIdentityLabel,
  knowledgeRegionIdentityOptions,
  knowledgeRegionSampleIdForIdentity,
  knowledgeRegionUnsysDistance,
  knowledgeRegionVisibleIdsFromSelection,
  parseKnowledgeRegionFigureMode,
  parseKnowledgeRegionFigureSpace,
  parseKnowledgeRegionFigureTrack,
  DEFAULT_AI_USE_THRESHOLD,
  presentKnowledgeRegionFigure,
  presentKnowledgeRegionPointDistances,
  resolveKnowledgeRegionPointKind,
  type KnowledgeRegionFigureMode,
  type KnowledgeRegionFigureSpace,
  type KnowledgeRegionFigureTrack,
  type KnowledgeRegionPointKind,
} from "@/lib/regions/knowledge-region-figure";
import type { StoredRecordView } from "@/lib/behavior-record";
import type { FlowPowRow } from "@/lib/flow-embedding";
import {
  dashboardKnowledgeRegionUncertaintyModelPath,
  type KnowledgeRegionUncertaintyModelRender,
} from "@/lib/regions/knowledge-region-unsys-paths";
import {
  organizationIdJsonBody,
  withOrganizationId,
} from "@/lib/organization/active-organization-client";
import {
  DASHBOARD_KNOWLEDGE_REGIONS_PATH,
  dashboardKnowledgeRegionSimulationPath,
} from "@/lib/dashboard-knowledge-regions";
import {
  DASHBOARD_REGION_SIMULATION_JOBS_PATH,
  EXPLORATION_STRATEGIES,
  explorationStrategyFromSimulatedEmbedding,
  parseCustomExplorationStrategy,
  REGION_SIMULATION_DEFAULT_SAMPLES,
  REGION_SIMULATION_MAX_SAMPLES,
  REGION_SIMULATION_MIN_SAMPLES,
  type ExplorationStrategyId,
} from "@/lib/regions/region-simulation";
import {
  clampSamplesPerAiUse,
  publicAiUseCatalog,
  REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE,
} from "@/lib/regions/region-simulation-ai-use-catalog";
import {
  type KnowledgeRegionDetails,
  type KnowledgeRegionDetailsSample,
} from "@/lib/regions/knowledge-region-details";
import { PROTOCOL_LABEL, productRegionNewPath } from "@/lib/product-flow";
import { parseLtiRosterNames } from "@/lib/lti/nrps";
import { pollRegionSimulationJob } from "@/lib/regions/region-simulation-client";

const FIGURE_SCREEN = {
  width: KNOWLEDGE_REGION_MAP_SIZE,
  height: KNOWLEDGE_REGION_MAP_SIZE,
  margin: 36,
};

const CONTROL_SELECT =
  "h-7 w-full min-w-0 border border-white/20 bg-black px-2 font-mono text-[11px] text-white outline-none focus:border-white/55";
const MODE_BTN =
  "h-7 flex-1 border text-[10px] uppercase tracking-[0.14em]";
const MODE_ON = `${MODE_BTN} border-white bg-white/10 text-white`;
const MODE_OFF = `${MODE_BTN} border-white/20 text-neutral-500 hover:text-white`;
const ZOOM_BTN =
  "h-7 min-w-7 border border-white/25 bg-black/70 px-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-40";
const POINT_KIND_IDS: readonly KnowledgeRegionPointKind[] = [
  "simulated",
  "ai_use",
  "cohort",
  "analysis",
];

function toggleId<T extends string>(current: readonly T[], id: T): T[] {
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
}

export function KnowledgeRegionPage({
  regionId,
  detailsUrl,
  mode = "view",
  chrome = "app",
  initialDetails = null,
  initialTheme = null,
  initialView = null,
  initialSpace = null,
  initialTrack = null,
  initialProjection = null,
  initialIdentity = null,
}: {
  regionId: string;
  detailsUrl?: string;
  mode?: "view" | "edit";
  chrome?: "app" | "standalone" | "figure";
  initialDetails?: KnowledgeRegionDetails | null;
  initialTheme?: RegionDemoTheme | null;
  initialView?: DemoTabId | null;
  initialSpace?: KnowledgeRegionFigureSpace | null;
  initialTrack?: KnowledgeRegionFigureTrack | null;
  initialProjection?: KnowledgeRegionFigureProjection | null;
  initialIdentity?: string | null;
}) {
  const router = useRouter();
  const productLabel = PROTOCOL_LABEL;
  const figureOnly = chrome === "figure";
  const standalone = chrome === "standalone" || figureOnly;
  const [demoTheme, setDemoTheme] = useState<RegionDemoTheme>(initialTheme ?? "dark");
  const figurePalette = useMemo(
    () => (standalone ? regionFigurePalette(demoTheme) : null),
    [demoTheme, standalone],
  );
  const modeOn = standalone
    ? "kr-seg-btn flex-1 min-h-9 rounded-[1px] px-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] max-md:min-h-11 touch-manipulation"
    : MODE_ON;
  const modeOff = standalone
    ? "kr-seg-btn flex-1 min-h-9 rounded-[1px] px-2.5 font-mono text-[11px] uppercase tracking-[0.08em] max-md:min-h-11 touch-manipulation"
    : MODE_OFF;
  const zoomBtn = standalone
    ? "kr-control-btn h-8 min-w-8 rounded-[2px] px-2.5 font-mono text-xs font-medium touch-manipulation disabled:cursor-not-allowed disabled:opacity-100"
    : ZOOM_BTN;
  const controlSelect = standalone
    ? "kr-select h-9 min-h-9 w-full min-w-0 rounded-[2px] px-2.5 font-mono text-xs outline-none max-md:min-h-11 touch-manipulation"
    : CONTROL_SELECT;
  const [details, setDetails] = useState<KnowledgeRegionDetails | null>(initialDetails);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!initialDetails);
  const [visibleClusterIds, setVisibleClusterIds] = useState<string[] | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(() => {
    if (!initialIdentity || !initialDetails?.samples.length) return null;
    const points = initialDetails.samples.map((sample) => ({
      id: sample.id,
      identity: sample.identity,
      createdAt: sample.embedding.created_at ?? null,
    }));
    const direct = initialDetails.samples.find(
      (sample) => sample.id === initialIdentity || sample.identity === initialIdentity,
    );
    return (
      knowledgeRegionSampleIdForIdentity({
        points,
        identityKey: direct ? knowledgeRegionIdentityKey(direct) : initialIdentity,
      }) ?? null
    );
  });
  const [visiblePointKinds, setVisiblePointKinds] = useState<KnowledgeRegionPointKind[]>(() => {
    const present = POINT_KIND_IDS.filter((kind) =>
      (initialDetails?.samples ?? []).some((sample) => sample.pointKind === kind),
    );
    return present.length ? present : ["simulated"];
  });
  const [figureProjection, setFigureProjection] = useState<KnowledgeRegionFigureProjection>(() =>
    initialProjection ? parseKnowledgeRegionFigureProjection(initialProjection) : "pca12",
  );
  const [figureMode, setFigureMode] = useState<KnowledgeRegionFigureMode>(() => {
    const space = initialSpace ? parseKnowledgeRegionFigureSpace(initialSpace) : "full";
    const track = initialTrack ? parseKnowledgeRegionFigureTrack(initialTrack) : "individual";
    return knowledgeRegionFigureMode(space, track);
  });
  const [demoTab, setDemoTab] = useState<DemoTabId>(() =>
    standalone
      ? parseDemoTab({
          view: initialView,
          space: initialSpace,
          track: initialTrack,
          identity: initialIdentity,
          hasClassDrift: Boolean(initialDetails?.classDrift),
        })
      : initialView === "drift" && Boolean(initialDetails?.classDrift)
        ? "drift"
        : "map",
  );
  const regionView: "map" | "drift" = demoTab === "drift" ? "drift" : "map";
  const setRegionView = useCallback((next: "map" | "drift") => {
    setDemoTab(next);
  }, []);

  useEffect(() => {
    if (!standalone) return;
    if (initialTheme) return;
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(REGION_DEMO_THEME_STORAGE_KEY);
    } catch {
      stored = null;
    }
    const prefersDark =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
        : true;
    setDemoTheme(
      resolveInitialRegionDemoTheme({
        storedTheme: stored,
        prefersDark,
      }),
    );
  }, [initialTheme, standalone]);

  const applyDemoTheme = useCallback((next: RegionDemoTheme) => {
    setDemoTheme(next);
    try {
      window.localStorage.setItem(REGION_DEMO_THEME_STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable */
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("theme")) {
        url.searchParams.set("theme", next);
        window.history.replaceState(null, "", url.toString());
      }
    }
  }, []);
  const [figureZoom, setFigureZoom] = useState(KNOWLEDGE_REGION_FIGURE_ZOOM_FIT);
  const [figurePan, setFigurePan] = useState({ x: 0, y: 0 });
  const [figureFrameSize, setFigureFrameSize] = useState(KNOWLEDGE_REGION_MAP_SIZE);
  const [figureDragging, setFigureDragging] = useState(false);
  const [showDistanceLines, setShowDistanceLines] = useState(true);
  const [figureHover, setFigureHover] = useState<{
    id: string;
    label: string;
    x: number;
    y: number;
  } | null>(null);
  const figureFrameRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<KnowledgeRegionFigureCamera>({
    zoom: KNOWLEDGE_REGION_FIGURE_ZOOM_FIT,
    panX: 0,
    panY: 0,
  });
  const figureEaseRef = useRef<number | null>(null);
  const projectionEaseRef = useRef<number | null>(null);
  const displayProjectionRef = useRef<Array<{ id: string; x: number; y: number }>>([]);
  const [displayProjectionCoords, setDisplayProjectionCoords] = useState<
    Array<{ id: string; x: number; y: number }>
  >([]);
  const figureDragRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const figurePannedRef = useRef(false);
  const [runPow, setRunPow] = useState<FlowPowRow[]>([]);
  const [runRecord, setRunRecord] = useState<StoredRecordView | null>(null);
  const [unsysModel, setUnsysModel] = useState<KnowledgeRegionUncertaintyModelRender | null>(null);
  const [rosterNames, setRosterNames] = useState<Record<string, string>>({});
  const [addStrategyIds, setAddStrategyIds] = useState<ExplorationStrategyId[]>([]);
  const [customName, setCustomName] = useState("");
  const [customInstructions, setCustomInstructions] = useState("");
  const [customStrategies, setCustomStrategies] = useState<
    Array<{ id: ExplorationStrategyId; name: string; instructions: string }>
  >([]);
  const [addSamples, setAddSamples] = useState(REGION_SIMULATION_DEFAULT_SAMPLES);
  const [addAiUseIds, setAddAiUseIds] = useState<string[]>([]);
  const [addAiUseSamples, setAddAiUseSamples] = useState(REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE);
  const [aiUseThreshold, setAiUseThreshold] = useState(DEFAULT_AI_USE_THRESHOLD);
  const [simBusy, setSimBusy] = useState(false);
  const [simError, setSimError] = useState("");
  const figureSpace = knowledgeRegionFigureSpace(figureMode);
  const figureTrack = knowledgeRegionFigureTrack(figureMode);

  const loadDetails = useCallback(() => {
    if (initialDetails) {
      return () => undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    const href =
      detailsUrl ||
      `${DASHBOARD_KNOWLEDGE_REGIONS_PATH}/${encodeURIComponent(regionId)}`;
    void fetch(standalone ? href : withOrganizationId(href))
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(errorMessageFromBody(payload, "Could not load knowledge region"));
        }
        const next = payload.details as KnowledgeRegionDetails | undefined;
        if (!cancelled) {
          setDetails(next && next.id ? next : null);
          setRosterNames(parseLtiRosterNames(payload.rosterNames));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDetails(null);
          setRosterNames({});
          setError(err instanceof Error ? err.message : "Could not load knowledge region");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [regionId, detailsUrl, initialDetails, standalone]);

  useEffect(() => {
    return loadDetails();
  }, [loadDetails]);

  const clusterIds = useMemo(
    () => (details?.clusters ?? []).map((cluster) => cluster.id),
    [details?.clusters],
  );

  const samples = useMemo(() => {
    const listed = details?.samples ?? [];
    return listed.filter((sample) => {
      if (!visiblePointKinds.includes(sample.pointKind)) return false;
      if (
        sample.clusterId &&
        !clusterVisibleInKnowledgeRegion(sample.clusterId, visibleClusterIds)
      ) {
        return sample.pointKind !== "simulated";
      }
      return true;
    });
  }, [details?.samples, visibleClusterIds, visiblePointKinds]);

  const identityPoints = useMemo(
    () =>
      samples.map((sample) => ({
        id: sample.id,
        identity: sample.identity,
        createdAt: sample.embedding.created_at ?? null,
      })),
    [samples],
  );

  const identityOptions = useMemo(
    () => knowledgeRegionIdentityOptions(identityPoints, rosterNames),
    [identityPoints, rosterNames],
  );

  const selectedSample: KnowledgeRegionDetailsSample | null =
    samples.find((sample) => sample.id === selectedSampleId) ?? null;
  const selectedIdentityKey = selectedSample
    ? knowledgeRegionIdentityKey(selectedSample)
    : "";

  const inspect: DataStudioInspectPayload | null = useMemo(() => {
    const vector = selectedSample?.embedding?.vector;
    if (!selectedSample || !Array.isArray(vector) || vector.length < 8) return null;
    const base = inspectStudioEmbedding(selectedSample.embedding);
    if (!base) return null;
    if (!runPow.length && !runRecord) return base;
    return mergeStudioInspectPow(base, runPow, runRecord);
  }, [runPow, runRecord, selectedSample]);

  const pointDistances = useMemo(() => {
    if (!details || !selectedSample) {
      return { strategy: [], aiUse: [], all: [] };
    }
    return presentKnowledgeRegionPointDistances({
      vector: selectedSample.embedding.vector,
      strategyClusters: details.clusters,
      aiUseClusters: details.aiUseClusters,
      regions: details.regions,
      precomputed: selectedSample.clusterDistances,
    });
  }, [details, selectedSample]);
  const clusterDistances = pointDistances.all;

  useEffect(() => {
    if (standalone || !selectedSample?.run_id) {
      setRunPow([]);
      setRunRecord(null);
      return;
    }
    let cancelled = false;
    void fetch(withOrganizationId(knowledgeRegionRunPath(regionId, selectedSample.run_id)))
      .then(async (response) => {
        const body = (await response.json().catch(() => ({}))) as {
          pow?: FlowPowRow[];
          record?: StoredRecordView | null;
        };
        if (!cancelled && response.ok && Array.isArray(body.pow)) {
          setRunPow(body.pow);
          setRunRecord(body.record ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRunPow([]);
          setRunRecord(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [regionId, selectedSample?.id, selectedSample?.run_id, standalone]);

  useEffect(() => {
    if (standalone || !details?.id || !selectedSample) {
      setUnsysModel(null);
      return;
    }
    let cancelled = false;
    const candidateId =
      String(selectedSample.identity || selectedSample.id || "").trim() || selectedSample.id;
    const href = dashboardKnowledgeRegionUncertaintyModelPath(details.id, {
      candidateId,
      runId: selectedSample.run_id || selectedSample.id,
    });
    void fetch(withOrganizationId(href))
      .then(async (response) => {
        const body = (await response.json().catch(() => ({}))) as KnowledgeRegionUncertaintyModelRender;
        if (!cancelled && response.ok && body?.overlay) {
          setUnsysModel(body);
        }
      })
      .catch(() => {
        if (!cancelled) setUnsysModel(null);
      });
    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- load run once per selected sample id
  }, [details?.id, selectedSample?.id, selectedSample?.identity, selectedSample?.run_id, standalone]);

  useEffect(() => {
    if (selectedSample && !visiblePointKinds.includes(selectedSample.pointKind)) {
      setSelectedSampleId(null);
    }
  }, [selectedSample, visiblePointKinds]);

  useEffect(() => {
    if (selectedSampleId) setShowDistanceLines(true);
  }, [selectedSampleId]);

  useEffect(() => {
    if (!selectedSampleId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedSampleId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedSampleId]);

  const projection = useMemo(() => {
    if (details?.visualProjection) {
      return {
        algorithm: "pca" as const,
        coords: details.visualProjection.coords,
        regionOverlays: details.visualProjection.parentCenter
          ? [
              {
                id: details.id,
                screenX: details.visualProjection.parentCenter.x,
                screenY: details.visualProjection.parentCenter.y,
              },
            ]
          : [],
      };
    }
    if (!details?.embeddings.length) return null;
    const view = buildDataStudioProjectionView({
      embeddings: details.embeddings,
      regions: details.regions,
      algorithm: "pca",
      screen: FIGURE_SCREEN,
    });
    const screenZ = knowledgeRegionFigureScreenZFromJoint({
      coords: view.coords,
      jointVectors: [
        ...details.embeddings.map((row) => studioEmbeddingVector(row)),
        ...details.regions.map((region) =>
          Array.isArray(region.centroid) ? region.centroid : [],
        ),
      ],
    });
    return {
      ...view,
      coords: view.coords.map((point, index) => ({
        ...point,
        screenZ: screenZ[index] ?? 0,
      })),
    };
  }, [details]);

  const targetProjectionCoords = useMemo(() => {
    if (!projection) return [];
    return projection.coords.map((point) => {
      const z =
        "screenZ" in point && typeof point.screenZ === "number" && Number.isFinite(point.screenZ)
          ? point.screenZ
          : 0;
      return {
        id: point.id,
        ...knowledgeRegionFigureProjectionCoords(
          { x: point.screenX, y: point.screenY, z },
          figureProjection,
        ),
      };
    });
  }, [figureProjection, projection]);

  useEffect(() => {
    const to = targetProjectionCoords;
    if (!to.length) {
      displayProjectionRef.current = [];
      setDisplayProjectionCoords([]);
      return;
    }
    const from = displayProjectionRef.current;
    if (projectionEaseRef.current != null) {
      cancelAnimationFrame(projectionEaseRef.current);
      projectionEaseRef.current = null;
    }
    if (!from.length) {
      displayProjectionRef.current = to;
      setDisplayProjectionCoords(to);
      return;
    }
    const started = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / KNOWLEDGE_REGION_FIGURE_PROJECTION_EASE);
      const next = lerpKnowledgeRegionFigureCoords(from, to, knowledgeRegionFigureEase(t));
      displayProjectionRef.current = next;
      setDisplayProjectionCoords(next);
      if (t < 1) {
        projectionEaseRef.current = requestAnimationFrame(tick);
        return;
      }
      projectionEaseRef.current = null;
    };
    projectionEaseRef.current = requestAnimationFrame(tick);
    return () => {
      if (projectionEaseRef.current != null) {
        cancelAnimationFrame(projectionEaseRef.current);
        projectionEaseRef.current = null;
      }
    };
  }, [targetProjectionCoords]);

  const figure = useMemo(() => {
    if (!details || !projection) return null;
    const parentOverlay = projection.regionOverlays.find((region) => region.id === details.id);
    const shown = new Map(
      (displayProjectionCoords.length ? displayProjectionCoords : targetProjectionCoords).map(
        (point) => [point.id, point] as const,
      ),
    );
    return presentKnowledgeRegionFigure({
      points: projection.coords.map((point) => {
        const sample = details.samples.find((row) => row.id === point.id);
        const xy = shown.get(point.id);
        const z =
          "screenZ" in point && typeof point.screenZ === "number" && Number.isFinite(point.screenZ)
            ? point.screenZ
            : 0;
        return {
          id: point.id,
          x: xy?.x ?? point.screenX,
          y: xy?.y ?? point.screenY,
          z,
          origin: point.origin,
          clusterId: sample?.clusterId ?? null,
          identity: point.identity,
          pointKind: sample?.pointKind,
          vector: sample?.embedding.vector?.length ? sample.embedding.vector : null,
          createdAt: sample?.embedding.created_at ?? null,
          unsysDistance:
            sample?.unsysDistance ?? knowledgeRegionUnsysDistance(sample?.embedding.raw),
          nearestAiUseDistance: sample?.nearestAiUseDistance ?? null,
          nearestAiUseClusterId: sample?.nearestAiUseClusterId ?? null,
          nearestAiUseLabel: sample?.nearestAiUseLabel ?? null,
        };
      }),
      clusters: details.clusters.map((cluster) => ({
        id: cluster.id,
        strategyName: cluster.strategyName,
        vector: details.regions.find((region) => region.id === cluster.id)?.centroid ?? null,
      })),
      aiUseClusters: (details.aiUseClusters ?? []).map((cluster) => ({
        id: cluster.id,
        strategyName: cluster.strategyName,
        vector: details.regions.find((region) => region.id === cluster.id)?.centroid ?? null,
      })),
      aiUseThreshold,
      parent: {
        id: details.id,
        name: details.name,
        center: parentOverlay
          ? { x: parentOverlay.screenX, y: parentOverlay.screenY }
          : null,
      },
      visiblePointKinds,
      analysisLabel: knowledgeRegionAnalysisPointLabel(PROTOCOL_LABEL),
      visibleClusterIds,
      selectedPointId: selectedSampleId,
      mode: figureMode,
      showDistanceLines: knowledgeRegionFigureShowDistanceLines({
        space: figureSpace,
        enabled: Boolean(selectedSampleId) && showDistanceLines,
      }),
      clusterDistances: selectedSampleId ? pointDistances.all : [],
    });
  }, [
    aiUseThreshold,
    details,
    displayProjectionCoords,
    figureMode,
    figureSpace,
    pointDistances.all,
    projection,
    selectedSampleId,
    showDistanceLines,
    targetProjectionCoords,
    visibleClusterIds,
    visiblePointKinds,
  ]);

  const pathIds = useMemo(
    () => new Set((figure?.path?.steps ?? []).map((step) => step.id)),
    [figure?.path],
  );

  const figureViewBox = useMemo(
    () =>
      knowledgeRegionFigureViewBox({
        size: figure?.map.size ?? KNOWLEDGE_REGION_MAP_SIZE,
        zoom: figureZoom,
        panX: figurePan.x,
        panY: figurePan.y,
      }),
    [figure?.map.size, figurePan.x, figurePan.y, figureZoom],
  );
  const overviewLabels = knowledgeRegionFigureOverviewLabels(figureZoom);
  const pointLabelReach = knowledgeRegionFigureLabelOffset(figureZoom);
  const mapSize = figure?.map.size ?? KNOWLEDGE_REGION_MAP_SIZE;
  const pointHitRadius = knowledgeRegionFigureHitRadius({
    viewBoxWidth: figureViewBox.width,
    frameSize: figureFrameSize,
  });
  const figureTooltip = figureHover
    ? {
        ...figureHover,
        ...knowledgeRegionFigureTooltipOffset({
          localX: figureHover.x,
          localY: figureHover.y,
          frameWidth: figureFrameSize,
          frameHeight: figureFrameSize,
        }),
      }
    : null;

  function cancelFigureEase() {
    if (figureEaseRef.current != null) {
      cancelAnimationFrame(figureEaseRef.current);
      figureEaseRef.current = null;
    }
  }

  function commitFigureCamera(next: KnowledgeRegionFigureCamera, ease = false) {
    const size = mapSize;
    const target: KnowledgeRegionFigureCamera = {
      zoom: next.zoom,
      panX: clampKnowledgeRegionFigurePan(next.panX, size, next.zoom),
      panY: clampKnowledgeRegionFigurePan(next.panY, size, next.zoom),
    };
    if (!ease) {
      cancelFigureEase();
      cameraRef.current = target;
      setFigureZoom(target.zoom);
      setFigurePan({ x: target.panX, y: target.panY });
      return;
    }
    cancelFigureEase();
    const from = cameraRef.current;
    const started = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / KNOWLEDGE_REGION_FIGURE_CAMERA_EASE);
      const eased = 1 - (1 - t) ** 3;
      const camera = knowledgeRegionFigureLerpCamera(from, target, eased, size);
      cameraRef.current = camera;
      setFigureZoom(camera.zoom);
      setFigurePan({ x: camera.panX, y: camera.panY });
      if (t < 1) {
        figureEaseRef.current = requestAnimationFrame(tick);
        return;
      }
      figureEaseRef.current = null;
    };
    figureEaseRef.current = requestAnimationFrame(tick);
  }

  function applyFigureZoom(next: number, ease = true) {
    const zoom = next;
    commitFigureCamera(
      {
        zoom,
        panX: clampKnowledgeRegionFigurePan(cameraRef.current.panX, mapSize, zoom),
        panY: clampKnowledgeRegionFigurePan(cameraRef.current.panY, mapSize, zoom),
      },
      ease,
    );
  }

  function zoomFigureTowardClient(clientX: number, clientY: number, nextZoom: number, ease = false) {
    const frame = figureFrameRef.current;
    if (!frame) {
      applyFigureZoom(nextZoom, ease);
      return;
    }
    const camera = cameraRef.current;
    const view = knowledgeRegionFigureViewBox({
      size: mapSize,
      zoom: camera.zoom,
      panX: camera.panX,
      panY: camera.panY,
    });
    const rect = frame.getBoundingClientRect();
    const focus = knowledgeRegionFigureClientToMap({
      clientX,
      clientY,
      frame: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      viewBox: view,
    });
    commitFigureCamera(
      knowledgeRegionFigureZoomToward({
        size: mapSize,
        zoom: camera.zoom,
        panX: camera.panX,
        panY: camera.panY,
        nextZoom,
        focusX: focus.x,
        focusY: focus.y,
      }),
      ease,
    );
  }

  function fitFigure() {
    commitFigureCamera(
      { zoom: KNOWLEDGE_REGION_FIGURE_ZOOM_FIT, panX: 0, panY: 0 },
      true,
    );
  }

  function focusIdentity() {
    const key =
      selectedIdentityKey ||
      (selectedSample ? knowledgeRegionIdentityKey(selectedSample) : "") ||
      identityOptions[0]?.id ||
      "";
    if (!key) return;
    if (figureTrack !== "path") setTrack("path");
    if (key !== selectedIdentityKey) selectIdentity(key);
    const points = (figure?.glyphs ?? []).filter(
      (point) => knowledgeRegionIdentityKey(point) === key,
    );
    commitFigureCamera(
      knowledgeRegionFigureFocusOnPoints(points, mapSize),
      true,
    );
  }

  function figureMapPoint(clientX: number, clientY: number) {
    const frame = figureFrameRef.current;
    if (!frame) return null;
    const rect = frame.getBoundingClientRect();
    const camera = cameraRef.current;
    const view = knowledgeRegionFigureViewBox({
      size: mapSize,
      zoom: camera.zoom,
      panX: camera.panX,
      panY: camera.panY,
    });
    return {
      localX: clientX - rect.left,
      localY: clientY - rect.top,
      map: knowledgeRegionFigureClientToMap({
        clientX,
        clientY,
        frame: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        viewBox: view,
      }),
    };
  }

  function hoverFigurePoint(clientX: number, clientY: number) {
    const located = figureMapPoint(clientX, clientY);
    if (!located || !figure) return;
    const hit = knowledgeRegionFigureHitTest(figure.glyphs, located.map.x, located.map.y, pointHitRadius);
    if (!hit) {
      setFigureHover(null);
      return;
    }
    const sample = details?.samples.find((row) => row.id === hit.id);
    const kind = resolveKnowledgeRegionPointKind(sample ?? hit);
    const farFromAiUse = figureSpace === "ai_use" && hit.closeToAiUse === false;
    const nearestHint =
      hit.nearestAiUseLabel && typeof hit.nearestAiUseDistance === "number"
        ? `${hit.nearestAiUseLabel} · ${formatStudioHighDimDistance(hit.nearestAiUseDistance)}`
        : hit.nearestAiUseLabel || "";
    const identity = standalone
      ? sample?.identity || hit.identity || hit.id
      : knowledgeRegionIdentityLabel(hit.identity, rosterNames) || hit.identity || hit.id;
    setFigureHover({
      id: hit.id,
      label: [identity, nearestHint, farFromAiUse ? "not close to any AI use" : "", kind === "ai_use" ? "AI use" : ""]
        .filter(Boolean)
        .join(" · "),
      x: located.localX,
      y: located.localY,
    });
  }

  function onFigurePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as Element | null;
    if (target?.closest?.("[data-knowledge-region-figure-zoom-controls]")) return;
    cancelFigureEase();
    figurePannedRef.current = false;
    figureDragRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      panX: cameraRef.current.panX,
      panY: cameraRef.current.panY,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional on some pointers */
    }
  }

  function onFigurePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = figureDragRef.current;
    const frame = figureFrameRef.current;
    if (!drag) {
      hoverFigurePoint(event.clientX, event.clientY);
      return;
    }
    if (!frame) return;
    const isClick = knowledgeRegionFigurePointerIsClick({
      startX: drag.clientX,
      startY: drag.clientY,
      endX: event.clientX,
      endY: event.clientY,
    });
    if (isClick) {
      hoverFigurePoint(event.clientX, event.clientY);
      return;
    }
    figurePannedRef.current = true;
    setFigureHover(null);
    if (cameraRef.current.zoom <= KNOWLEDGE_REGION_FIGURE_ZOOM_FIT) return;
    const width = frame.clientWidth || 1;
    const camera = cameraRef.current;
    const view = knowledgeRegionFigureViewBox({
      size: mapSize,
      zoom: camera.zoom,
      panX: camera.panX,
      panY: camera.panY,
    });
    const scale = view.width / width;
    const nextX = drag.panX - (event.clientX - drag.clientX) * scale;
    const nextY = drag.panY - (event.clientY - drag.clientY) * scale;
    setFigureDragging(true);
    commitFigureCamera({
      zoom: camera.zoom,
      panX: nextX,
      panY: nextY,
    });
  }

  function onFigurePointerUp(event: PointerEvent<HTMLDivElement>) {
    const drag = figureDragRef.current;
    if (drag) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* already released */
      }
    }
    const isClick =
      !!drag &&
      !figurePannedRef.current &&
      knowledgeRegionFigurePointerIsClick({
        startX: drag.clientX,
        startY: drag.clientY,
        endX: event.clientX,
        endY: event.clientY,
      });
    figureDragRef.current = null;
    setFigureDragging(false);
    figurePannedRef.current = false;
    if (!isClick || !figure) return;
    const located = figureMapPoint(event.clientX, event.clientY);
    if (!located) return;
    const hit = knowledgeRegionFigureHitTest(
      figure.glyphs,
      located.map.x,
      located.map.y,
      pointHitRadius,
    );
    setSelectedSampleId(hit?.id ?? null);
  }

  function onFigureDoubleClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    zoomFigureTowardClient(
      event.clientX,
      event.clientY,
      knowledgeRegionFigureZoomIn(cameraRef.current.zoom),
      true,
    );
  }

  useEffect(() => {
    return () => {
      if (figureEaseRef.current != null) {
        cancelAnimationFrame(figureEaseRef.current);
      }
      if (projectionEaseRef.current != null) {
        cancelAnimationFrame(projectionEaseRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const frame = figureFrameRef.current;
    if (!frame) return;
    const syncSize = () => {
      const width = frame.clientWidth || KNOWLEDGE_REGION_MAP_SIZE;
      setFigureFrameSize(width);
    };
    syncSize();
    const observer = new ResizeObserver(syncSize);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [figure, demoTab]);

  useEffect(() => {
    const frame = figureFrameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const camera = cameraRef.current;
      const size = KNOWLEDGE_REGION_MAP_SIZE;
      const nextZoom = knowledgeRegionFigureZoomFromWheel(
        camera.zoom,
        event.deltaY,
        event.deltaMode,
      );
      const rect = frame.getBoundingClientRect();
      const view = knowledgeRegionFigureViewBox({
        size,
        zoom: camera.zoom,
        panX: camera.panX,
        panY: camera.panY,
      });
      const focus = knowledgeRegionFigureClientToMap({
        clientX: event.clientX,
        clientY: event.clientY,
        frame: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        viewBox: view,
      });
      const next = knowledgeRegionFigureZoomToward({
        size,
        zoom: camera.zoom,
        panX: camera.panX,
        panY: camera.panY,
        nextZoom,
        focusX: focus.x,
        focusY: focus.y,
      });
      if (figureEaseRef.current != null) {
        cancelAnimationFrame(figureEaseRef.current);
        figureEaseRef.current = null;
      }
      cameraRef.current = next;
      setFigureZoom(next.zoom);
      setFigurePan({ x: next.panX, y: next.panY });
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => frame.removeEventListener("wheel", onWheel);
  }, [figure, demoTab]);

  function selectIdentity(key: string) {
    const id = knowledgeRegionSampleIdForIdentity({
      points: identityPoints,
      identityKey: key,
      currentId: selectedSampleId,
    });
    if (id) setSelectedSampleId(id);
  }

  function setMode(next: KnowledgeRegionFigureMode) {
    const mode = parseKnowledgeRegionFigureMode(next);
    setFigureMode(mode);
    if (knowledgeRegionFigureTrack(mode) !== "path" || selectedSampleId) return;
    const first = identityOptions[0];
    if (first) selectIdentity(first.id);
  }

  function setSpace(next: KnowledgeRegionFigureSpace) {
    setMode(
      knowledgeRegionFigureMode(parseKnowledgeRegionFigureSpace(next), figureTrack),
    );
  }

  function setTrack(next: KnowledgeRegionFigureTrack) {
    setMode(
      knowledgeRegionFigureMode(figureSpace, parseKnowledgeRegionFigureTrack(next)),
    );
  }

  const showEdit = mode === "edit" && !standalone;
  const showInspect = mode === "view" && !standalone;
  const classDriftSeries = standalone ? details?.classDrift : undefined;
  const showClassDrift = Boolean(classDriftSeries) && regionView === "drift";

  const clusterColorIndex = useMemo(() => {
    const map = new Map<string, number>();
    (details?.clusters ?? []).forEach((cluster, index) => {
      map.set(cluster.id, index);
    });
    return map;
  }, [details?.clusters]);

  const aiUseColorIndex = useMemo(() => {
    const map = new Map<string, number>();
    (details?.aiUseClusters ?? []).forEach((cluster, index) => {
      map.set(cluster.id, index);
    });
    return map;
  }, [details?.aiUseClusters]);

  const themedClusterColor = useCallback(
    (clusterId: string, fallback: string, forBadge = false): string => {
      if (!figurePalette) return fallback;
      if (aiUseColorIndex.has(clusterId)) {
        const index = aiUseColorIndex.get(clusterId) ?? 0;
        const list = forBadge ? figurePalette.aiUseBadgeColors : figurePalette.aiUseColors;
        return list[index % list.length] ?? fallback;
      }
      const index = clusterColorIndex.get(clusterId) ?? 0;
      const list = forBadge ? figurePalette.clusterBadgeColors : figurePalette.clusterColors;
      return list[index % list.length] ?? fallback;
    },
    [aiUseColorIndex, clusterColorIndex, figurePalette],
  );

  useEffect(() => {
    if (!standalone) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "t" || event.key === "T") {
        event.preventDefault();
        applyDemoTheme(toggleRegionDemoTheme(demoTheme));
        return;
      }
      const tabHotkeys: Record<string, DemoTabId> = {
        "1": "overview",
        "2": "drift",
        "3": "approaches",
        "4": "ai_use",
        "5": "paths",
        "6": "map",
      };
      const hotkeyTab = tabHotkeys[event.key];
      if (hotkeyTab) {
        if (hotkeyTab === "drift" && !classDriftSeries) return;
        if (hotkeyTab === "ai_use" && !details?.aiUseClusters?.length) return;
        event.preventDefault();
        setDemoTab(hotkeyTab);
        return;
      }
      if (demoTab === "map") {
        if (event.key === "+" || event.key === "=") {
          event.preventDefault();
          applyFigureZoom(knowledgeRegionFigureZoomIn(cameraRef.current.zoom));
        } else if (event.key === "-") {
          event.preventDefault();
          applyFigureZoom(knowledgeRegionFigureZoomOut(cameraRef.current.zoom));
        } else if (event.key === "0") {
          event.preventDefault();
          fitFigure();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const simulationPath = dashboardKnowledgeRegionSimulationPath(regionId);
  const catalogStrategyIds = new Set(EXPLORATION_STRATEGIES.map((row) => row.id));
  const existingCustomStrategies = (details?.strategies ?? []).filter(
    (row) => row.id && !catalogStrategyIds.has(row.id),
  );
  const recoveredCustomStrategies = (() => {
    const seen = new Set<string>();
    const out: Array<{ id: ExplorationStrategyId; name: string; instructions: string }> = [];
    for (const sample of details?.samples ?? []) {
      const strategy = explorationStrategyFromSimulatedEmbedding(sample.embedding);
      if (!strategy || catalogStrategyIds.has(strategy.id) || seen.has(strategy.id)) continue;
      if (!strategy.instructions) continue;
      seen.add(strategy.id);
      out.push({
        id: strategy.id,
        name: strategy.name,
        instructions: strategy.instructions,
      });
    }
    return out;
  })();
  function addCustomStrategy() {
    const parsed = parseCustomExplorationStrategy({
      name: customName,
      instructions: customInstructions,
    });
    if (!parsed) return;
    setCustomStrategies((current) =>
      current.some((row) => row.id === parsed.id) ? current : [...current, parsed],
    );
    setAddStrategyIds((current) =>
      current.includes(parsed.id) ? current : [...current, parsed.id],
    );
    setCustomName("");
    setCustomInstructions("");
  }

  async function pollSimulationJob(jobId: string): Promise<Record<string, unknown>> {
    return pollRegionSimulationJob({
      jobId,
      jobsPath: DASHBOARD_REGION_SIMULATION_JOBS_PATH,
    });
  }

  async function mutateSimulation(body: Record<string, unknown>): Promise<void> {
    setSimBusy(true);
    setSimError("");
    try {
      const response = await fetch(withOrganizationId(simulationPath), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(organizationIdJsonBody(body)),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(errorMessageFromBody(payload, "Could not add simulated samples"));
      }
      if (payload.type === "jobs") {
        const jobId = String(payload.jobId || payload.explorationJobId || "");
        const done = jobId ? await pollSimulationJob(jobId) : payload;
        const follow = String(done.followUpJobId || payload.aiUseJobId || "");
        if (follow) await pollSimulationJob(follow);
      }
      loadDetails();
    } catch (err) {
      setSimError(err instanceof Error ? err.message : "Could not update simulated data");
    } finally {
      setSimBusy(false);
    }
  }

  async function trashRegion(): Promise<void> {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Trash this knowledge region? Data on the flows stays.")
    ) {
      return;
    }
    setSimBusy(true);
    setSimError("");
    try {
      const response = await fetch(
        withOrganizationId(
          `${DASHBOARD_KNOWLEDGE_REGIONS_PATH}/${encodeURIComponent(regionId)}`,
        ),
        { method: "DELETE" },
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(errorMessageFromBody(payload, "Could not trash knowledge region"));
      }
      router.push(productRegionNewPath());
    } catch (err) {
      setSimError(err instanceof Error ? err.message : "Could not trash knowledge region");
      setSimBusy(false);
    }
  }

  const editCard = showEdit && details ? (
              <FlowFormCard data-knowledge-region-simulation="" data-knowledge-region-edit="">
                <div className="space-y-5">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[2px] text-neutral-500">
                      Simulated data
                    </p>
                    <p className="mt-1 text-sm text-neutral-400">
                      Add another simulation round to this region, including a custom behaviour
                      strategy. Simulated and human data stay on the flows if you trash the
                      region.
                    </p>
                  </div>
                  <fieldset className="space-y-2" data-knowledge-region-add-strategies="">
                    <legend className={FLOW_FORM_LABEL}>Add exploration strategies</legend>
                    {EXPLORATION_STRATEGIES.map((strategy) => (
                      <label
                        key={strategy.id}
                        className="flex cursor-pointer items-start gap-3 border border-white/20 px-3 py-2 text-sm text-white"
                      >
                        <input
                          type="checkbox"
                          checked={addStrategyIds.includes(strategy.id)}
                          onChange={() => setAddStrategyIds(toggleId(addStrategyIds, strategy.id))}
                          data-knowledge-region-add-strategy={strategy.id}
                        />
                        <span>
                          <span className="block">{strategy.name}</span>
                          <span className="block text-xs text-neutral-400">{strategy.description}</span>
                        </span>
                      </label>
                    ))}
                    {existingCustomStrategies.map((strategy) => (
                      <label
                        key={strategy.id}
                        className="flex cursor-pointer items-start gap-3 border border-white/20 px-3 py-2 text-sm text-white"
                      >
                        <input
                          type="checkbox"
                          checked={addStrategyIds.includes(strategy.id)}
                          onChange={() => setAddStrategyIds(toggleId(addStrategyIds, strategy.id))}
                          data-knowledge-region-add-strategy={strategy.id}
                        />
                        <span>{strategy.name}</span>
                      </label>
                    ))}
                    {customStrategies.map((strategy) => (
                      <label
                        key={strategy.id}
                        className="flex cursor-pointer items-start gap-3 border border-white/20 px-3 py-2 text-sm text-white"
                        data-knowledge-region-custom-strategy={strategy.id}
                      >
                        <input
                          type="checkbox"
                          checked={addStrategyIds.includes(strategy.id)}
                          onChange={() => setAddStrategyIds(toggleId(addStrategyIds, strategy.id))}
                          data-knowledge-region-add-strategy={strategy.id}
                        />
                        <span>
                          <span className="block">{strategy.name}</span>
                          <span className="block text-xs text-neutral-400">{strategy.instructions}</span>
                        </span>
                      </label>
                    ))}
                    <div className="space-y-2 border border-dashed border-white/20 px-3 py-3">
                      <p className="font-mono text-[10px] uppercase tracking-[2px] text-neutral-500">
                        Custom strategy
                      </p>
                      <input
                        value={customName}
                        onChange={(event) => setCustomName(event.target.value)}
                        placeholder="Strategy name"
                        data-knowledge-region-custom-name=""
                        className={FLOW_FORM_INPUT}
                      />
                      <textarea
                        value={customInstructions}
                        onChange={(event) => setCustomInstructions(event.target.value)}
                        placeholder="Prompt for this exploration style"
                        rows={3}
                        data-knowledge-region-custom-instructions=""
                        className={FLOW_FORM_TEXTAREA}
                      />
                      <button
                        type="button"
                        disabled={!customName.trim() || !customInstructions.trim()}
                        onClick={addCustomStrategy}
                        data-knowledge-region-add-custom=""
                        className={FLOW_GHOST_BTN}
                      >
                        Add strategy
                      </button>
                    </div>
                  </fieldset>
                  <label className="block space-y-1">
                    <span className={FLOW_FORM_LABEL}>Samples per strategy</span>
                    <input
                      type="number"
                      min={REGION_SIMULATION_MIN_SAMPLES}
                      max={REGION_SIMULATION_MAX_SAMPLES}
                      value={addSamples}
                      onChange={(event) =>
                        setAddSamples(
                          Math.max(
                            REGION_SIMULATION_MIN_SAMPLES,
                            Math.min(
                              REGION_SIMULATION_MAX_SAMPLES,
                              Math.round(
                                Number(event.target.value) || REGION_SIMULATION_DEFAULT_SAMPLES,
                              ),
                            ),
                          ),
                        )
                      }
                      data-knowledge-region-add-samples=""
                      className={FLOW_FORM_INPUT}
                    />
                  </label>
                  <fieldset className="space-y-2" data-knowledge-region-add-ai-use="">
                    <legend className={FLOW_FORM_LABEL}>AI-use models</legend>
                    {publicAiUseCatalog().map((row) => (
                      <label
                        key={row.id}
                        className="flex cursor-pointer items-start gap-3 border border-white/20 px-3 py-2 text-sm text-white"
                      >
                        <input
                          type="checkbox"
                          checked={addAiUseIds.includes(row.id)}
                          onChange={() => setAddAiUseIds(toggleId(addAiUseIds, row.id))}
                          data-knowledge-region-add-ai-use={row.id}
                        />
                        <span>
                          <span className="block">{row.displayName}</span>
                          <span className="block text-xs text-neutral-400">
                            {row.thinkingLabel} · training {row.training}
                          </span>
                        </span>
                      </label>
                    ))}
                    <label className="block space-y-1">
                      <span className={FLOW_FORM_LABEL}>Samples per AI-use model</span>
                      <input
                        type="number"
                        min={3}
                        max={12}
                        value={addAiUseSamples}
                        onChange={(event) =>
                          setAddAiUseSamples(clampSamplesPerAiUse(event.target.value))
                        }
                        data-knowledge-region-add-ai-use-samples=""
                        className={FLOW_FORM_INPUT}
                      />
                    </label>
                  </fieldset>
                  <button
                    type="button"
                    disabled={simBusy || (!addStrategyIds.length && !addAiUseIds.length)}
                    data-knowledge-region-add-simulation=""
                    className={FLOW_PRIMARY_BTN}
                    onClick={() =>
                      void mutateSimulation({
                        strategyIds: addStrategyIds,
                        customStrategies: [
                          ...recoveredCustomStrategies,
                          ...customStrategies,
                        ].filter((row) => addStrategyIds.includes(row.id)),
                        samplesPerStrategy: addSamples,
                        aiUseCatalogIds: addAiUseIds,
                        samplesPerAiUse: addAiUseSamples,
                      })
                    }
                  >
                    {simBusy ? "Updating simulation…" : "Add simulated samples"}
                  </button>
                  {simError ? <p className="text-sm text-red-300">{simError}</p> : null}
                  {details.clusters.length ? (
                    <ul className="space-y-2" data-knowledge-region-edit-clusters="">
                      {details.clusters.map((cluster) => (
                        <li
                          key={cluster.id}
                          className="flex items-center justify-between gap-3 border border-white/15 px-3 py-2 text-sm text-white"
                        >
                          <span>
                            {cluster.strategyName}
                            <span className="ml-2 text-neutral-500">{cluster.sampleCount}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <button
                    type="button"
                    disabled={simBusy}
                    data-knowledge-region-trash=""
                    className={FLOW_DANGER_BTN}
                    onClick={() => void trashRegion()}
                  >
                    Trash knowledge region
                  </button>
                </div>
              </FlowFormCard>
  ) : null;

  const regionMapCard = details && mode === "view" && (figure || classDriftSeries) ? (
                <FlowFormCard
                  className={
                    standalone
                      ? "kr-card flex min-h-0 min-w-0 flex-1 flex-col space-y-0 overflow-x-hidden p-0 sm:p-0 md:overflow-hidden"
                      : "overflow-hidden p-4 sm:p-5"
                  }
                >
                  {showClassDrift && classDriftSeries ? (
                    <KnowledgeRegionClassDrift series={classDriftSeries} theme={demoTheme} />
                  ) : null}
                  {figure && !showClassDrift ? (
                  <div
                    className={
                      standalone
                        ? "grid min-h-0 min-w-0 w-full flex-1 items-start gap-0 md:h-full md:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] md:items-stretch"
                        : "grid items-start gap-5 lg:grid-cols-[7fr_3fr]"
                    }
                  >
                  <div
                    className={
                      standalone
                        ? "relative flex min-h-0 min-w-0 w-full items-center justify-center bg-[var(--kr-plate)] p-2 sm:p-4 md:h-full md:border-r md:border-[var(--kr-border)]"
                        : "contents"
                    }
                  >
                  <div
                    ref={figureFrameRef}
                    className={`relative aspect-square min-w-0 w-full max-w-full overflow-hidden touch-manipulation select-none ${
                      standalone
                        ? "mx-auto max-h-[min(100vw,calc(100dvh-11rem))] max-w-[min(100%,calc(100dvh-11rem))] bg-[var(--kr-plate)] md:h-full md:w-auto md:max-h-full md:max-w-full"
                        : "bg-black"
                    } ${
                      figureDragging
                        ? "cursor-grabbing"
                        : figureZoom > KNOWLEDGE_REGION_FIGURE_ZOOM_FIT
                          ? "cursor-grab"
                          : ""
                    }`}
                    data-knowledge-region-figure-frame=""
                    data-knowledge-region-figure-zoom={String(figureZoom)}
                    onPointerDown={onFigurePointerDown}
                    onPointerMove={onFigurePointerMove}
                    onPointerUp={onFigurePointerUp}
                    onPointerCancel={onFigurePointerUp}
                    onDoubleClick={onFigureDoubleClick}
                    onPointerLeave={() => {
                      if (!figureDragRef.current) setFigureHover(null);
                    }}
                  >
                  <div
                    className="absolute right-2 top-2 z-10 flex gap-1"
                    data-knowledge-region-figure-zoom-controls=""
                    onPointerDown={(event) => event.stopPropagation()}
                    onDoubleClick={(event) => event.stopPropagation()}
                  >
                    <button
                      type="button"
                      className={zoomBtn}
                      data-knowledge-region-figure-zoom-out=""
                      aria-label="Zoom out"
                      disabled={figureZoom <= KNOWLEDGE_REGION_FIGURE_ZOOM_FIT}
                      onClick={() => applyFigureZoom(knowledgeRegionFigureZoomOut(figureZoom))}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className={zoomBtn}
                      data-knowledge-region-figure-zoom-fit=""
                      aria-label="Fit figure"
                      onClick={() => fitFigure()}
                    >
                      Fit
                    </button>
                    <button
                      type="button"
                      className={zoomBtn}
                      data-knowledge-region-figure-zoom-in=""
                      aria-label="Zoom in"
                      onClick={() => applyFigureZoom(knowledgeRegionFigureZoomIn(figureZoom))}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className={zoomBtn}
                      data-knowledge-region-identity-focus=""
                      aria-label="Identity focus"
                      disabled={!selectedIdentityKey && !identityOptions[0]}
                      onClick={() => focusIdentity()}
                    >
                      Focus
                    </button>
                  </div>
                  <svg
                    viewBox={figureViewBox.value}
                    className="block h-full w-full max-w-full overflow-visible"
                    data-knowledge-region-figure=""
                    data-knowledge-region-figure-mode={figureMode}
                    role="img"
                    aria-label={`${details.name} embedding map`}
                  >
                    <defs>
                      <clipPath id={`kr-disk-${details.id}`}>
                        <circle cx={figure.map.cx} cy={figure.map.cy} r={figure.map.radius} />
                      </clipPath>
                    </defs>
                    <circle
                      cx={figure.map.cx}
                      cy={figure.map.cy}
                      r={figure.map.radius}
                      fill={figurePalette ? figurePalette.diskFill : "#070707"}
                      stroke={figurePalette ? figurePalette.rimStroke : "rgba(255,255,255,0.42)"}
                      strokeWidth={figurePalette ? 1.2 : 1.1}
                      data-knowledge-region-rim=""
                    />
                    <g data-knowledge-region-polar="" pointerEvents="none">
                      {figure.grid.rings.map((r) => (
                        <circle
                          key={r}
                          cx={figure.grid.cx}
                          cy={figure.grid.cy}
                          r={r}
                          fill="none"
                          stroke={figurePalette ? figurePalette.gridRingStroke : "rgba(255,255,255,0.12)"}
                          strokeWidth={r === figure.map.radius ? 0 : 0.8}
                        />
                      ))}
                      {figure.grid.spokes.map((spoke, index) => (
                        <line
                          key={index}
                          x1={spoke.x1}
                          y1={spoke.y1}
                          x2={spoke.x2}
                          y2={spoke.y2}
                          stroke={figurePalette ? figurePalette.gridSpokeStroke : "rgba(255,255,255,0.1)"}
                          strokeWidth={0.75}
                        />
                      ))}
                      {figure.aiUsePlot ? (
                        <g data-knowledge-region-ai-use-scale="">
                          <circle
                            cx={figure.map.cx}
                            cy={figure.map.cy}
                            r={figure.aiUsePlot.thresholdRadius}
                            fill="none"
                            stroke={
                              figurePalette
                                ? figurePalette.aiUseThresholdStroke
                                : "rgba(255,255,255,0.55)"
                            }
                            strokeWidth={1.25}
                            strokeDasharray="5 4"
                            data-knowledge-region-ai-use-threshold-ring=""
                          />
                          <text
                            x={figure.map.cx}
                            y={figure.map.cy + 4}
                            textAnchor="middle"
                            fill={
                              figurePalette ? figurePalette.aiUseScaleText : "rgba(255,255,255,0.72)"
                            }
                            fontSize={10}
                            fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                          >
                            Close
                          </text>
                          <text
                            x={figure.map.cx}
                            y={figure.map.cy + figure.map.radius - 10}
                            textAnchor="middle"
                            fill={
                              figurePalette ? figurePalette.aiUseScaleText : "rgba(255,255,255,0.72)"
                            }
                            fontSize={10}
                            fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                          >
                            Far · {formatStudioHighDimDistance(figure.aiUsePlot.scale)}
                          </text>
                        </g>
                      ) : null}
                    </g>
                    <g clipPath={`url(#kr-disk-${details.id})`}>
                      {figure.sections.map((section) => {
                        const sectionColor = themedClusterColor(section.clusterId, section.color);
                        return (
                          <path
                            key={section.clusterId}
                            d={section.path}
                            fill={sectionColor}
                            fillOpacity={figurePalette ? figurePalette.sectionFillOpacity : 0.16}
                            stroke={sectionColor}
                            strokeOpacity={figurePalette ? figurePalette.sectionStrokeOpacity : 0.55}
                            strokeWidth={1}
                            pointerEvents="none"
                            data-knowledge-region-section={section.clusterId}
                          />
                        );
                      })}
                      {figure.contours.map((contour) => {
                        const contourColor = themedClusterColor(contour.clusterId, contour.color);
                        return (
                          <path
                            key={`${contour.clusterId}-${contour.level}`}
                            d={contour.path}
                            fill={contourColor}
                            fillOpacity={
                              figurePalette
                                ? figurePalette.contourFillBase +
                                  contour.level * figurePalette.contourFillStep
                                : 0.07 + contour.level * 0.09
                            }
                            fillRule="nonzero"
                            stroke={contourColor}
                            strokeOpacity={
                              figurePalette
                                ? figurePalette.contourStrokeBase -
                                  contour.level * figurePalette.contourStrokeStep
                                : 0.55 - contour.level * 0.1
                            }
                            strokeWidth={1.05 - contour.level * 0.18}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            pointerEvents="none"
                            data-knowledge-region-contour={contour.clusterId}
                            data-knowledge-region-contour-level={contour.level}
                          />
                        );
                      })}
                      {figure.rays.map((ray) => (
                        <g
                          key={`${ray.kind}:${ray.clusterId}`}
                          data-knowledge-region-ray={ray.clusterId}
                          data-knowledge-region-distance-line={ray.kind}
                          pointerEvents="none"
                        >
                          <line
                            x1={ray.x1}
                            y1={ray.y1}
                            x2={ray.x2}
                            y2={ray.y2}
                            stroke={figurePalette ? figurePalette.rayStroke : "rgba(255,255,255,0.55)"}
                            strokeWidth={1}
                            strokeDasharray="3.5 3"
                          />
                          {knowledgeRegionFigureShowSegmentLabel(
                            ray.x1,
                            ray.y1,
                            ray.x2,
                            ray.y2,
                            figureZoom,
                          ) ? (
                            <g
                              transform={knowledgeRegionFigureLabelTransform(
                                ray.midX,
                                ray.midY,
                                figureZoom,
                              )}
                              data-knowledge-region-figure-label="ray"
                            >
                              <rect
                                x={-20}
                                y={-8.5}
                                width={40}
                                height={16}
                                rx={2}
                                fill={figurePalette ? figurePalette.labelPillFill : "#0b0b0b"}
                                stroke={
                                  figurePalette
                                    ? figurePalette.labelPillStroke
                                    : "rgba(255,255,255,0.25)"
                                }
                              />
                              <text
                                x={0}
                                y={3}
                                textAnchor="middle"
                                fill={
                                  figurePalette
                                    ? figurePalette.labelPillText
                                    : "rgba(255,255,255,0.82)"
                                }
                                fontSize={9.5}
                                fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                              >
                                {ray.label}
                              </text>
                            </g>
                          ) : null}
                        </g>
                      ))}
                      {figure.path ? (
                        <g data-knowledge-region-path={figure.path.key} pointerEvents="none">
                          {figure.path.segments.map((segment) => (
                            <g
                              key={`${segment.fromId}:${segment.toId}`}
                              data-knowledge-region-path-segment={`${segment.fromId}:${segment.toId}`}
                            >
                              <line
                                x1={segment.x1}
                                y1={segment.y1}
                                x2={segment.x2}
                                y2={segment.y2}
                                stroke={
                                  figurePalette ? figurePalette.pathStroke : "rgba(255,255,255,0.72)"
                                }
                                strokeWidth={1.5}
                              />
                              {knowledgeRegionFigureShowSegmentLabel(
                                segment.x1,
                                segment.y1,
                                segment.x2,
                                segment.y2,
                                figureZoom,
                              ) ? (
                                <g
                                  transform={knowledgeRegionFigureLabelTransform(
                                    segment.midX,
                                    segment.midY,
                                    figureZoom,
                                  )}
                                  data-knowledge-region-figure-label="segment"
                                >
                                  <rect
                                    x={-20}
                                    y={-8.5}
                                    width={40}
                                    height={16}
                                    rx={2}
                                    fill={figurePalette ? figurePalette.labelPillFill : "#0b0b0b"}
                                    stroke={
                                      figurePalette
                                        ? figurePalette.labelPillStroke
                                        : "rgba(255,255,255,0.25)"
                                    }
                                  />
                                  <text
                                    x={0}
                                    y={3}
                                    textAnchor="middle"
                                    fill={
                                      figurePalette
                                        ? figurePalette.labelPillText
                                        : "rgba(255,255,255,0.82)"
                                    }
                                    fontSize={9.5}
                                    fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                                  >
                                    {segment.label}
                                  </text>
                                </g>
                              ) : null}
                            </g>
                          ))}
                          {figure.path.steps.map((step) => {
                            const offset = knowledgeRegionFigureStepLabelOffset(
                              step,
                              figure.path!.steps,
                              figureZoom,
                            );
                            return (
                              <g
                                key={step.id}
                                transform={knowledgeRegionFigureLabelTransform(
                                  step.x,
                                  step.y,
                                  figureZoom,
                                )}
                                data-knowledge-region-figure-label="step"
                                data-knowledge-region-path-step={step.id}
                              >
                                <text
                                  x={offset.x}
                                  y={offset.y}
                                  fill={
                                    figurePalette ? figurePalette.stepText : "rgba(255,255,255,0.9)"
                                  }
                                  fontSize={10}
                                  fontWeight={600}
                                  fontFamily="var(--font-arch-mono), ui-monospace, monospace"
                                >
                                  {step.index}
                                </text>
                              </g>
                            );
                          })}
                        </g>
                      ) : null}
                      {figure.glyphs.map((point) => {
                        const kind = resolveKnowledgeRegionPointKind(point);
                        const farFromAiUse =
                          figureSpace === "ai_use" && point.closeToAiUse === false;
                        const fill = figurePalette
                          ? farFromAiUse
                            ? figurePalette.pointFar
                            : kind === "simulated"
                              ? figurePalette.pointSimulated
                              : kind === "analysis"
                                ? figurePalette.pointAnalysis
                                : kind === "ai_use"
                                  ? figurePalette.pointAiUse
                                  : figurePalette.pointCohort
                          : farFromAiUse
                            ? "rgba(255,255,255,0.32)"
                            : kind === "simulated"
                              ? STUDIO_SIMULATED_FILL
                              : kind === "analysis"
                                ? KNOWLEDGE_REGION_ANALYSIS_FILL
                                : kind === "ai_use"
                                  ? "#c48b6a"
                                  : STUDIO_HUMAN_FILL;
                        const open = point.glyph === "open-circle" || point.glyph === "open-diamond";
                        const selected = point.id === selectedSampleId;
                        const hovered = figureHover?.id === point.id;
                        const onPath = figureTrack !== "path" || pathIds.has(point.id);
                        const radius = selected || hovered ? 5.8 : 4.4;
                        const rosterName = knowledgeRegionIdentityLabel(
                          point.identity,
                          rosterNames,
                        );
                        const showRosterName = Boolean(
                          point.identity && rosterNames[String(point.identity).trim()],
                        );
                        const nearestHint =
                          point.nearestAiUseLabel &&
                          typeof point.nearestAiUseDistance === "number"
                            ? `${point.nearestAiUseLabel} · ${formatStudioHighDimDistance(point.nearestAiUseDistance)}`
                            : point.nearestAiUseLabel || "";
                        const titleParts = [
                          showRosterName ? rosterName : point.identity || point.id,
                          nearestHint,
                          farFromAiUse ? "not close to any AI use" : "",
                        ].filter(Boolean);
                        return (
                          <g
                            key={point.id}
                            className="cursor-pointer"
                            opacity={onPath ? (farFromAiUse ? 0.5 : 1) : 0.22}
                            data-knowledge-region-figure-point={point.id}
                            data-knowledge-region-glyph={point.glyph}
                            data-knowledge-region-point-kind={kind}
                            data-knowledge-region-ai-use-close={
                              figureSpace === "ai_use" ? String(point.closeToAiUse !== false) : undefined
                            }
                            data-knowledge-region-on-path={
                              figureTrack === "path" ? String(onPath) : undefined
                            }
                            onPointerEnter={(event) => {
                              const frame = figureFrameRef.current;
                              if (!frame) return;
                              const rect = frame.getBoundingClientRect();
                              setFigureHover({
                                id: point.id,
                                label: titleParts.join(" · "),
                                x: event.clientX - rect.left,
                                y: event.clientY - rect.top,
                              });
                            }}
                            onPointerLeave={() => {
                              setFigureHover((current) =>
                                current?.id === point.id ? null : current,
                              );
                            }}
                          >
                            {hovered ? (
                              <circle
                                cx={point.x}
                                cy={point.y}
                                r={Math.max(pointHitRadius, radius) + 1.6}
                                fill="none"
                                stroke={figurePalette ? figurePalette.hoverStroke : "white"}
                                strokeOpacity={0.85}
                                strokeWidth={1.15 * knowledgeRegionFigureLabelScale(figureZoom)}
                                data-knowledge-region-glyph-hover=""
                                pointerEvents="none"
                              />
                            ) : null}
                            <circle
                              cx={point.x}
                              cy={point.y}
                              r={pointHitRadius}
                              fill={fill}
                              fillOpacity={0.001}
                              stroke="none"
                              pointerEvents="all"
                              data-knowledge-region-glyph-hit=""
                            />
                            {point.glyph === "diamond" || point.glyph === "open-diamond" ? (
                              <polygon
                                points={diamondGlyphPoints(point.x, point.y, radius)}
                                fill={fill}
                                fillOpacity={open ? 0.001 : 1}
                                stroke={fill}
                                strokeWidth={open ? 1.45 : 1.1}
                                pointerEvents="none"
                              />
                            ) : (
                              <circle
                                cx={point.x}
                                cy={point.y}
                                r={radius}
                                fill={fill}
                                fillOpacity={open ? 0.001 : 1}
                                stroke={fill}
                                strokeWidth={open ? 1.45 : 1.1}
                                pointerEvents="none"
                              />
                            )}
                            {showRosterName && figureTrack !== "path" ? (
                              <g
                                transform={knowledgeRegionFigureLabelTransform(
                                  point.x,
                                  point.y,
                                  figureZoom,
                                )}
                                data-knowledge-region-figure-label="roster"
                                data-knowledge-region-roster-name={point.id}
                              >
                                <text
                                  x={pointLabelReach}
                                  y={3}
                                  fill={
                                    figurePalette
                                      ? figurePalette.rosterText
                                      : "rgba(255,255,255,0.92)"
                                  }
                                  fontSize={9.5}
                                  fontFamily="var(--font-arch-sans), ui-sans-serif, system-ui, sans-serif"
                                >
                                  {rosterName}
                                </text>
                              </g>
                            ) : null}
                          </g>
                        );
                      })}
                      {figure.centroids.map((centroid) => (
                        <g
                          key={centroid.id}
                          data-knowledge-region-center={centroid.id}
                          stroke={themedClusterColor(centroid.id, centroid.color, true)}
                          strokeWidth={1.35}
                          pointerEvents="none"
                        >
                          <line
                            x1={centroid.x - 7}
                            y1={centroid.y}
                            x2={centroid.x + 7}
                            y2={centroid.y}
                          />
                          <line
                            x1={centroid.x}
                            y1={centroid.y - 7}
                            x2={centroid.x}
                            y2={centroid.y + 7}
                          />
                        </g>
                      ))}
                      {figure.focus ? (
                        <g pointerEvents="none">
                          {figurePalette ? (
                            <circle
                              cx={figure.focus.x}
                              cy={figure.focus.y}
                              r={11 * knowledgeRegionFigureLabelScale(figureZoom)}
                              fill="none"
                              stroke={figurePalette.focusHalo}
                              strokeWidth={3 * knowledgeRegionFigureLabelScale(figureZoom)}
                            />
                          ) : null}
                          <circle
                            cx={figure.focus.x}
                            cy={figure.focus.y}
                            r={11 * knowledgeRegionFigureLabelScale(figureZoom)}
                            fill="none"
                            stroke={figurePalette ? figurePalette.focusStroke : "white"}
                            strokeWidth={1.5 * knowledgeRegionFigureLabelScale(figureZoom)}
                            data-knowledge-region-focus=""
                          />
                        </g>
                      ) : null}
                    </g>
                    {overviewLabels
                      ? figure.badges.map((badge) => {
                          const badgeColor =
                            badge.kind === "focus"
                              ? figurePalette
                                ? figurePalette.focusStroke
                                : badge.color
                              : themedClusterColor(badge.id, badge.color, true);
                          const badgeW = figurePalette ? badge.width + 10 : badge.width;
                          const badgeH = figurePalette ? 21 : 18;
                          return (
                            <g
                              key={badge.id}
                              transform={knowledgeRegionFigureLabelTransform(
                                badge.x + badge.width / 2,
                                badge.y + 9,
                                figureZoom,
                              )}
                              data-knowledge-region-figure-label="badge"
                              pointerEvents="none"
                              data-knowledge-region-badge={badge.kind}
                              data-knowledge-region-cluster-label={
                                badge.kind === "cluster" ? badge.id : undefined
                              }
                            >
                              <rect
                                x={-badgeW / 2}
                                y={-badgeH / 2}
                                width={badgeW}
                                height={badgeH}
                                rx={figurePalette ? 2.5 : 4}
                                fill={figurePalette ? figurePalette.badgeFill : "#101010"}
                                stroke={badgeColor}
                                strokeWidth={figurePalette ? 1.1 : 0.9}
                              />
                              <text
                                x={0}
                                y={3.8}
                                textAnchor="middle"
                                fill={badgeColor}
                                fontSize={figurePalette ? 10.5 : 10}
                                fontWeight={figurePalette ? 500 : 400}
                                fontFamily={
                                  figurePalette
                                    ? "var(--font-arch-mono), ui-monospace, monospace"
                                    : undefined
                                }
                              >
                                {badge.label}
                              </text>
                            </g>
                          );
                        })
                      : null}
                  </svg>
                  {figureTooltip ? (
                    <div
                      className={
                        standalone
                          ? "pointer-events-none absolute z-20 max-w-[min(18rem,calc(100%-1rem))] rounded-[2px] border border-[var(--kr-border-strong)] bg-[var(--kr-surface-elevated)] px-2.5 py-1.5 font-mono text-[11px] leading-snug text-[var(--kr-ink)] shadow-[var(--kr-shadow)]"
                          : "pointer-events-none absolute z-20 max-w-[min(16rem,calc(100%-1rem))] border border-white/25 bg-black/90 px-2 py-1 font-mono text-[10px] leading-snug text-white"
                      }
                      style={{ left: figureTooltip.x, top: figureTooltip.y }}
                      data-knowledge-region-figure-tooltip=""
                    >
                      {figureTooltip.label}
                    </div>
                  ) : null}
                  </div>
                  {standalone && figurePalette ? (
                    <div
                      className="pointer-events-none absolute bottom-2.5 left-3 z-10 hidden flex-wrap items-center gap-x-3.5 gap-y-1 rounded-[2px] border border-[var(--kr-border)] bg-[var(--kr-surface-elevated)]/90 px-2.5 py-1.5 font-mono text-[10px] text-[var(--kr-ink-secondary)] backdrop-blur-[2px] sm:flex"
                      aria-hidden
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <svg width="10" height="10" viewBox="0 0 10 10">
                          <polygon
                            points="5,1 9,5 5,9 1,5"
                            fill={figurePalette.pointAnalysis}
                            stroke={figurePalette.pointAnalysis}
                            strokeWidth="1"
                          />
                        </svg>
                        {knowledgeRegionAnalysisPointLabel(PROTOCOL_LABEL)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <svg width="10" height="10" viewBox="0 0 10 10">
                          <circle cx="5" cy="5" r="3.5" fill={figurePalette.pointCohort} />
                        </svg>
                        Reference
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <svg width="10" height="10" viewBox="0 0 10 10">
                          <circle
                            cx="5"
                            cy="5"
                            r="3.2"
                            fill="none"
                            stroke={figurePalette.pointSimulated}
                            strokeWidth="1.5"
                          />
                        </svg>
                        Simulated
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <svg width="10" height="10" viewBox="0 0 10 10">
                          <circle
                            cx="5"
                            cy="5"
                            r="3.2"
                            fill="none"
                            stroke={figurePalette.pointAiUse}
                            strokeWidth="1.5"
                          />
                        </svg>
                        AI use
                      </span>
                    </div>
                  ) : null}
                  </div>
                  <div
                    className={
                      standalone
                        ? "flex min-h-0 min-w-0 flex-col space-y-3.5 overflow-x-hidden border-t border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] px-4 py-3.5 md:h-full md:overflow-y-auto md:border-t-0 md:px-4 md:py-4"
                        : "flex min-h-0 flex-col space-y-2 border border-white/15 bg-black/50 px-3 py-2.5"
                    }
                    data-knowledge-region-controls=""
                  >
                    <div
                      className={standalone ? "shrink-0 space-y-3.5" : "shrink-0 space-y-3 md:space-y-2"}
                      data-knowledge-region-filters=""
                    >
                    <div className={standalone ? "space-y-2.5" : undefined} data-knowledge-region-figure-mode="">
                      <div data-knowledge-region-figure-space="">
                        <span
                          className={
                            standalone
                              ? "block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
                              : "text-[10px] uppercase tracking-wide text-neutral-500"
                          }
                        >
                          Space
                        </span>
                        <div
                          className={
                            standalone
                              ? "kr-seg-track mt-1 flex rounded-[2px] p-0.5"
                              : "mt-0.5 flex flex-wrap gap-1"
                          }
                          role="tablist"
                          aria-label="Figure space"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={figureSpace === "full"}
                            className={figureSpace === "full" ? modeOn : modeOff}
                            data-knowledge-region-figure-space-option="full"
                            onClick={() => setSpace("full")}
                          >
                            Full space
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={figureSpace === "quadrant"}
                            className={figureSpace === "quadrant" ? modeOn : modeOff}
                            data-knowledge-region-figure-space-option="quadrant"
                            data-knowledge-region-figure-mode-option="quadrant"
                            onClick={() => setSpace("quadrant")}
                          >
                            Quadrants
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={figureSpace === "ai_use"}
                            aria-disabled={!details.aiUseClusters?.length}
                            className={figureSpace === "ai_use" ? modeOn : modeOff}
                            data-knowledge-region-figure-space-option="ai_use"
                            title={
                              details.aiUseClusters?.length
                                ? "AI use"
                                : "Run AI-use simulation first."
                            }
                            onClick={() => {
                              if (details.aiUseClusters?.length) setSpace("ai_use");
                            }}
                          >
                            AI use
                          </button>
                        </div>
                      </div>
                      <div className={standalone ? undefined : "mt-2"} data-knowledge-region-figure-track="">
                        <span
                          className={
                            standalone
                              ? "block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
                              : "text-[10px] uppercase tracking-wide text-neutral-500"
                          }
                        >
                          Track
                        </span>
                        <div
                          className={
                            standalone
                              ? "kr-seg-track mt-1 flex rounded-[2px] p-0.5"
                              : "mt-0.5 flex flex-wrap gap-1"
                          }
                          role="tablist"
                          aria-label="Figure track"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={figureTrack === "individual"}
                            className={figureTrack === "individual" ? modeOn : modeOff}
                            data-knowledge-region-figure-track-option="individual"
                            data-knowledge-region-figure-mode-option="individual"
                            onClick={() => setTrack("individual")}
                          >
                            Individual
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={figureTrack === "path"}
                            className={figureTrack === "path" ? modeOn : modeOff}
                            data-knowledge-region-figure-track-option="path"
                            data-knowledge-region-figure-mode-option="path"
                            onClick={() => setTrack("path")}
                          >
                            Path
                          </button>
                        </div>
                      </div>
                      <div
                        className={
                          standalone
                            ? figureSpace === "full"
                              ? undefined
                              : "opacity-55 transition-opacity"
                            : "mt-2"
                        }
                        data-knowledge-region-figure-projection=""
                        data-knowledge-region-projection=""
                      >
                        <span
                          className={
                            standalone
                              ? "block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
                              : "text-[10px] uppercase tracking-wide text-neutral-500"
                          }
                        >
                          Projection
                        </span>
                        <div
                          className={
                            standalone
                              ? "kr-seg-track mt-1 flex rounded-[2px] p-0.5"
                              : "mt-0.5 flex flex-wrap gap-1"
                          }
                          role="tablist"
                          aria-label="Figure projection"
                        >
                          {KNOWLEDGE_REGION_FIGURE_PROJECTION_OPTIONS.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              role="tab"
                              aria-selected={figureProjection === option.id}
                              className={figureProjection === option.id ? modeOn : modeOff}
                              data-knowledge-region-figure-projection-option={option.id}
                              onClick={() =>
                                setFigureProjection(
                                  parseKnowledgeRegionFigureProjection(option.id),
                                )
                              }
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    {figureTrack === "path" ? (
                      <div
                        className={
                          standalone
                            ? "flex min-w-0 w-full flex-col gap-2 border-t border-[var(--kr-border)] pt-3"
                            : "flex min-w-0 w-full flex-col gap-1"
                        }
                      >
                      <label className="flex min-w-0 w-full flex-col gap-1">
                        <span
                          className={
                            standalone
                              ? "font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
                              : "text-[10px] uppercase tracking-wide text-neutral-500"
                          }
                        >
                          Identity
                        </span>
                        <select
                          className={controlSelect}
                          value={selectedIdentityKey}
                          onChange={(event) => selectIdentity(event.target.value)}
                          data-knowledge-region-identity=""
                        >
                          <option value="">Select identity</option>
                          {identityOptions.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className={zoomBtn}
                        data-knowledge-region-identity-focus=""
                        disabled={!selectedIdentityKey && !identityOptions[0]}
                        onClick={() => focusIdentity()}
                      >
                        Identity focus
                      </button>
                      </div>
                    ) : null}
                    {figureSpace === "ai_use" ? (
                      <div
                        className={
                          standalone
                            ? "flex min-w-0 w-full flex-col gap-2.5 border-t border-[var(--kr-border)] pt-3"
                            : "flex min-w-0 w-full flex-col gap-2"
                        }
                      >
                      <label className="flex min-w-0 w-full flex-col gap-1">
                        <span
                          className={
                            standalone
                              ? "flex items-baseline justify-between gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
                              : "text-[10px] uppercase tracking-wide text-neutral-500"
                          }
                        >
                          <span>L2 to nearest AI use</span>
                          {figure?.aiUsePlot ? (
                            <span
                              className={
                                standalone
                                  ? "tabular-nums text-[var(--kr-ink-secondary)]"
                                  : undefined
                              }
                            >
                              {standalone ? "" : " · "}ring {formatStudioHighDimDistance(aiUseThreshold)} / far{" "}
                              {formatStudioHighDimDistance(figure.aiUsePlot.scale)}
                            </span>
                          ) : null}
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={aiUseThreshold}
                          data-knowledge-region-ai-use-threshold=""
                          onChange={(event) => setAiUseThreshold(Number(event.target.value))}
                        />
                      </label>
                      {figure?.aiUsePlot ? (
                        <ul
                          className={
                            standalone
                              ? "flex min-w-0 flex-wrap gap-x-3.5 gap-y-1.5 font-mono text-[11px] tabular-nums text-[var(--kr-ink)]"
                              : "flex min-w-0 flex-wrap gap-x-3 gap-y-1.5 text-[10px] text-neutral-300"
                          }
                          data-knowledge-region-ai-use-legend=""
                        >
                          {figure.aiUsePlot.models.map((model) => (
                            <li
                              key={model.id}
                              className="flex min-w-0 max-w-full items-center gap-1.5"
                              data-knowledge-region-ai-use-legend-item={model.id}
                            >
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{
                                  background: standalone
                                    ? themedClusterColor(model.id, model.color)
                                    : model.color,
                                }}
                                aria-hidden
                              />
                              <span className="min-w-0 break-words">
                                {model.label}
                                <span
                                  className={
                                    standalone ? "text-[var(--kr-ink-muted)]" : "text-neutral-500"
                                  }
                                >
                                  {" "}
                                  · {model.count}
                                </span>
                              </span>
                            </li>
                          ))}
                          <li
                            className={
                              standalone
                                ? "flex min-w-0 max-w-full items-center gap-1.5 text-[var(--kr-ink-muted)]"
                                : "flex min-w-0 max-w-full items-center gap-1.5 text-neutral-500"
                            }
                            data-knowledge-region-ai-use-legend-item="far"
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{
                                background: figurePalette
                                  ? figurePalette.pointFar
                                  : "rgba(255,255,255,0.3)",
                              }}
                              aria-hidden
                            />
                            <span className="min-w-0 break-words">
                              Not close to any AI use
                              <span> · {figure.aiUsePlot.farCount}</span>
                            </span>
                          </li>
                        </ul>
                      ) : null}
                      </div>
                    ) : null}
                    <div
                      className={
                        standalone
                          ? "grid grid-cols-1 gap-2.5 border-t border-[var(--kr-border)] pt-3 sm:grid-cols-2 md:grid-cols-1"
                          : "space-y-2"
                      }
                    >
                    <div data-knowledge-region-clusters="">
                      <StudioMultiSelect
                        label="Clusters"
                        compact
                        themed={standalone}
                        showSearch={details.clusters.length > 6}
                        options={details.clusters.map((cluster) => ({
                          id: cluster.id,
                          label: cluster.strategyName,
                        }))}
                        selected={visibleClusterIds ?? clusterIds}
                        onChange={(ids) =>
                          setVisibleClusterIds(
                            knowledgeRegionVisibleIdsFromSelection(ids, clusterIds),
                          )
                        }
                        emptyLabel="None"
                        allLabel="All clusters"
                        plural="clusters"
                        searchPlaceholder="Search clusters"
                        marker="data-knowledge-region-clusters"
                      />
                    </div>
                    <div
                      data-knowledge-region-legend=""
                      data-knowledge-region-show-real={String(
                        visiblePointKinds.includes("cohort") ||
                          visiblePointKinds.includes("analysis"),
                      )}
                    >
                      <StudioMultiSelect
                        label="Points"
                        compact
                        themed={standalone}
                        showSearch={false}
                        options={POINT_KIND_IDS.map((id) => ({
                          id,
                          label:
                            id === "analysis"
                              ? knowledgeRegionAnalysisPointLabel(PROTOCOL_LABEL)
                              : id === "cohort"
                                ? "Reference"
                                : id === "ai_use"
                                  ? "AI use"
                                  : "Simulated",
                        }))}
                        selected={visiblePointKinds}
                        onChange={(ids) =>
                          setVisiblePointKinds(
                            POINT_KIND_IDS.filter((id) => ids.includes(id)),
                          )
                        }
                        emptyLabel="None"
                        allLabel="All types"
                        plural="types"
                        marker="data-knowledge-region-legend"
                      />
                    </div>
                    </div>
                    </div>
                    {selectedSample ? (
                      <div
                        className={
                          standalone
                            ? "flex min-h-0 flex-col space-y-2.5 rounded-[2px] border border-[var(--kr-border)] border-l-2 border-l-[var(--kr-gold)] bg-[var(--kr-surface)] px-3 py-2.5 md:flex-1 md:overflow-hidden"
                            : "flex min-h-0 flex-col space-y-2 border border-white/20 bg-black/70 px-2.5 py-2 md:flex-1 md:overflow-hidden"
                        }
                        data-knowledge-region-distance-card=""
                      >
                        <div className="flex shrink-0 items-center justify-between gap-2">
                          <p
                            className={
                              standalone
                                ? "min-w-0 truncate font-mono text-xs font-medium text-[var(--kr-ink)]"
                                : "min-w-0 text-[11px] leading-snug text-white"
                            }
                          >
                            {standalone
                              ? selectedSample.identity || "Selected point"
                              : knowledgeRegionIdentityLabel(
                                  selectedSample.identity,
                                  rosterNames,
                                ) || selectedSample.identity || "Selected point"}
                          </p>
                          <button
                            type="button"
                            className={
                              standalone
                                ? "shrink-0 rounded-[2px] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--kr-ink-muted)] hover:bg-[var(--kr-control-hover)] hover:text-[var(--kr-ink)] max-md:min-h-11"
                                : "shrink-0 text-[11px] text-neutral-500 hover:text-white"
                            }
                            data-knowledge-region-distance-card-close=""
                            onClick={() => setSelectedSampleId(null)}
                          >
                            Close
                          </button>
                        </div>
                        {figureSpace === "full" ? (
                          <label
                            className={
                              standalone
                                ? "flex shrink-0 cursor-pointer items-center gap-2 text-xs text-[var(--kr-ink-secondary)] max-md:min-h-11"
                                : "flex min-h-11 shrink-0 items-center gap-2 text-[11px] text-neutral-300"
                            }
                          >
                            <input
                              type="checkbox"
                              className={standalone ? "h-3.5 w-3.5" : "h-4 w-4 accent-white"}
                              checked={showDistanceLines}
                              onChange={(event) => setShowDistanceLines(event.target.checked)}
                              data-knowledge-region-distance-lines=""
                            />
                            Show distance lines
                          </label>
                        ) : null}
                        <div
                          className="min-h-0 space-y-2.5 overflow-y-auto"
                          data-knowledge-region-distance-list=""
                        >
                        {pointDistances.strategy.length ? (
                          <div data-knowledge-region-distance-group="strategy">
                            <p
                              className={
                                standalone
                                  ? "font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
                                  : "text-[10px] uppercase tracking-wide text-neutral-500"
                              }
                            >
                              Clusters
                            </p>
                            <ul
                              className={
                                standalone
                                  ? "mt-1 space-y-1 font-mono text-[11px] tabular-nums"
                                  : "mt-1 space-y-0.5 font-mono text-[11px]"
                              }
                            >
                              {pointDistances.strategy.map((row) => (
                                <li
                                  key={`strategy:${row.clusterId}`}
                                  className={
                                    standalone
                                      ? `flex justify-between gap-2 ${
                                          row.nearest
                                            ? "font-medium text-[var(--kr-ink)]"
                                            : "text-[var(--kr-ink-secondary)]"
                                        }`
                                      : `flex justify-between gap-2 ${row.nearest ? "text-white" : "text-neutral-400"}`
                                  }
                                  data-knowledge-region-distance={row.clusterId}
                                  data-knowledge-region-distance-nearest={String(row.nearest)}
                                >
                                  <span className="min-w-0 truncate">
                                    {row.label}
                                    {row.nearest ? " · nearest" : ""}
                                  </span>
                                  <span>{row.formatted}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                        {pointDistances.aiUse.length ? (
                          <div data-knowledge-region-distance-group="ai_use">
                            <p
                              className={
                                standalone
                                  ? "font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
                                  : "text-[10px] uppercase tracking-wide text-neutral-500"
                              }
                            >
                              AI use
                            </p>
                            <ul
                              className={
                                standalone
                                  ? "mt-1 space-y-1 font-mono text-[11px] tabular-nums"
                                  : "mt-1 space-y-0.5 font-mono text-[11px]"
                              }
                            >
                              {pointDistances.aiUse.map((row) => (
                                <li
                                  key={`ai_use:${row.clusterId}`}
                                  className={
                                    standalone
                                      ? `flex justify-between gap-2 ${
                                          row.nearest
                                            ? "font-medium text-[var(--kr-ink)]"
                                            : "text-[var(--kr-ink-secondary)]"
                                        }`
                                      : `flex justify-between gap-2 ${row.nearest ? "text-white" : "text-neutral-400"}`
                                  }
                                  data-knowledge-region-distance={row.clusterId}
                                  data-knowledge-region-distance-nearest={String(row.nearest)}
                                >
                                  <span className="min-w-0 truncate">
                                    {row.label}
                                    {row.nearest ? " · nearest" : ""}
                                  </span>
                                  <span>{row.formatted}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                        {!pointDistances.all.length ? (
                          <p
                            className={
                              standalone
                                ? "text-xs text-[var(--kr-ink-muted)]"
                                : "text-[11px] text-neutral-500"
                            }
                          >
                            No cluster distances for this point.
                          </p>
                        ) : null}
                        </div>
                      </div>
                    ) : null}
                  </div>
                  </div>
                  ) : null}
                </FlowFormCard>
  ) : null;

  const body = (
    <div
      className={
        standalone
          ? "flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col overflow-x-hidden md:overflow-hidden"
          : `${PRODUCT_CREATE_SHELL} min-h-[32rem]`
      }
      data-knowledge-region-details=""
      data-knowledge-region-mode={standalone ? "readonly" : mode}
      data-public-knowledge-region={standalone ? "" : undefined}
    >
      {standalone && details && mode === "view" && !figureOnly ? (
        <PublicRegionDemoDashboard
          details={details}
          activeTab={demoTab}
          theme={demoTheme}
          aiUseThreshold={aiUseThreshold}
          selectedIdentityKey={selectedIdentityKey}
          onSelectTab={setDemoTab}
          onThemeChange={applyDemoTheme}
          onAiUseThresholdChange={setAiUseThreshold}
          onSelectLearner={selectIdentity}
          onOpenPolarAiUseMap={() => {
            setFigureMode(knowledgeRegionFigureMode("ai_use", figureTrack));
            setDemoTab("map");
          }}
          onOpenLearnerOnMap={(identityKey) => {
            selectIdentity(identityKey);
            setFigureMode(knowledgeRegionFigureMode(figureSpace, "path"));
            setDemoTab("map");
          }}
          regionMapSlot={regionMapCard}
        />
      ) : figureOnly ? (
        regionMapCard
      ) : (
        <>
          {standalone ? (
            <header className="mx-auto flex w-full max-w-[1440px] shrink-0 items-center justify-between px-6 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
                  Uncertain Systems
                </p>
                <h1 className="whitespace-normal break-words text-base font-semibold text-[var(--kr-ink)]">
                  {loading ? "Loading class overview" : "Region not found"}
                </h1>
              </div>
            </header>
          ) : (
            <FlowFormHeader
              backHref={productRegionNewPath()}
              backLabel="Back to knowledge regions"
              title={
                details
                  ? mode === "edit"
                    ? `Edit ${details.name}`
                    : details.name
                  : loading
                    ? "Knowledge region"
                    : "Region not found"
              }
              description={
                mode === "edit"
                  ? "Add another simulation round. Trashing the region leaves flow data in place."
                  : details?.description ||
                    (loading
                      ? `Loading this ${productLabel.toLowerCase()} region.`
                      : `This ${productLabel.toLowerCase()} knowledge region could not be opened.`)
              }
              extra={
                details && mode === "view" && !standalone ? (
                  <div className="mt-6 space-y-4">
                    {classDriftSeries ? (
                      <div
                        className="inline-flex border border-white/15"
                        data-knowledge-region-view=""
                        role="tablist"
                        aria-label="Region view"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={regionView === "map"}
                          className={regionView === "map" ? MODE_ON : MODE_OFF}
                          data-knowledge-region-view-option="map"
                          onClick={() => setRegionView("map")}
                        >
                          Region
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={regionView === "drift"}
                          className={regionView === "drift" ? MODE_ON : MODE_OFF}
                          data-knowledge-region-view-option="drift"
                          onClick={() => setRegionView("drift")}
                        >
                          Class drift
                        </button>
                      </div>
                    ) : null}
                    <details
                      className="border border-white/15"
                      data-knowledge-region-summary=""
                    >
                      <summary className="cursor-pointer px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-400">
                        Region details
                      </summary>
                      <dl className="grid gap-4 border-t border-white/10 px-3 py-3 text-sm text-neutral-300 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <dt className={FLOW_FORM_LABEL}>Flows</dt>
                          <dd className="mt-1 text-white">
                            {details.flows.map((flow) => flow.name).join(", ") || "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className={FLOW_FORM_LABEL}>Strategies</dt>
                          <dd className="mt-1 text-white">
                            {details.strategies.map((row) => row.name).join(", ") || "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className={FLOW_FORM_LABEL}>Samples per strategy</dt>
                          <dd className="mt-1 text-white">{details.samplesPerStrategy || "—"}</dd>
                        </div>
                        <div>
                          <dt className={FLOW_FORM_LABEL}>Simulated samples</dt>
                          <dd className="mt-1 text-white">{details.simulatedCount}</dd>
                        </div>
                        <div>
                          <dt className={FLOW_FORM_LABEL}>Reference</dt>
                          <dd className="mt-1 text-white">{details.cohortCount}</dd>
                        </div>
                        <div>
                          <dt className={FLOW_FORM_LABEL}>
                            {knowledgeRegionAnalysisPointLabel(PROTOCOL_LABEL)}
                          </dt>
                          <dd className="mt-1 text-white">{details.analysisCount}</dd>
                        </div>
                      </dl>
                    </details>
                  </div>
                ) : null
              }
            />
          )}

          {error ? <p className="text-sm text-red-300">{error}</p> : null}

          {loading ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500">
              Loading
            </p>
          ) : details ? (
            <>
              {editCard}
              {regionMapCard}

              {showInspect && inspect && selectedSample ? (
                <KnowledgeRegionInspect
                  inspect={inspect}
                  sample={selectedSample}
                  distances={clusterDistances}
                  path={
                    figure?.path
                      ? {
                          ...figure.path,
                          label: knowledgeRegionIdentityLabel(figure.path.key, rosterNames),
                        }
                      : null
                  }
                  unsysDistance={
                    selectedSample.unsysDistance ??
                    knowledgeRegionUnsysDistance(selectedSample.embedding.raw)
                  }
                  aiUseNearest={
                    selectedSample.nearestAiUseLabel &&
                    typeof selectedSample.nearestAiUseDistance === "number"
                      ? {
                          label: selectedSample.nearestAiUseLabel,
                          formatted: formatStudioHighDimDistance(
                            selectedSample.nearestAiUseDistance,
                          ),
                        }
                      : null
                  }
                  mode={figureMode}
                  productKind={PROTOCOL_LABEL}
                  identityLabel={knowledgeRegionIdentityLabel(
                    selectedSample.identity,
                    rosterNames,
                  )}
                  unsysModel={unsysModel}
                  onClose={() => setSelectedSampleId(null)}
                  onSelectStep={setSelectedSampleId}
                />
              ) : null}
            </>
          ) : null}
        </>
      )}
    </div>
  );

  if (standalone) {
    return (
      <div
        className={
          figureOnly
            ? "flex min-h-[28rem] max-w-full flex-col overflow-hidden bg-[var(--kr-bg)] text-[var(--kr-ink)]"
            : "flex max-w-full flex-col overflow-x-hidden bg-[var(--kr-bg)] text-[var(--kr-ink)] max-md:min-h-dvh md:h-dvh md:overflow-hidden"
        }
        data-public-knowledge-region-shell=""
        data-region-theme={demoTheme}
        data-knowledge-region-figure-embed={figureOnly ? "" : undefined}
      >
        <main className="flex min-h-0 min-w-0 w-full flex-1 flex-col md:overflow-hidden">
          {body}
        </main>
      </div>
    );
  }

  return (
    <ProductSurface
      label={`${productLabel} knowledge region`}
      activeTab={dashboardTabForProductSurface(undefined, "region")}
    >
      {body}
    </ProductSurface>
  );
}
