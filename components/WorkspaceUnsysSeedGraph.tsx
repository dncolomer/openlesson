"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { inspectAuthorUnsysFocus } from "@/lib/author-unsys-model";
import {
  AUTHOR_UNSYS_ROOT_COLOR,
  authorUnsysGraphEdges,
  authorUnsysRegionColor,
  seedAuthorUnsysPositions,
  type AuthorUnsysGraphPoint,
} from "@/lib/author-unsys-layout";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import {
  graphDiamondEdge,
  graphDiamondPointsAttr,
  graphDiamondRadius,
} from "@/lib/graph-diamond";

const DRAG_THRESHOLD_PX = 4;
const GRID_FINE = 16;
const GRID_COARSE = 80;
const ZOOM_MIN = 0.12;
const ZOOM_MAX = 4;
const VISITED_COLOR = "#ffe14a";
const HERE_COLOR = "#ff1f1f";
const WALK_DIM_OPACITY = 0.22;
const WALK_EDGE_DIM_OPACITY = 0.16;

function walkOverlayEdgeKeys(
  sequence: ReadonlyMap<string, number> | null | undefined,
): Set<string> | null {
  if (!sequence || sequence.size === 0) return null;
  const ordered = [...sequence.entries()].sort((a, b) => a[1] - b[1]);
  const keys = new Set<string>();
  for (let i = 0; i < ordered.length - 1; i += 1) {
    keys.add(`${ordered[i][0]}->${ordered[i + 1][0]}`);
  }
  return keys;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pricedEdges(model: SessionBranchModel) {
  const prices = new Map<string, number>();
  for (const branch of model.branches) {
    for (const edge of branch.edges) {
      prices.set(`${branch.id}->${edge.toId}`, edge.price);
    }
  }
  return authorUnsysGraphEdges(model).map((edge) => ({
    ...edge,
    price: prices.get(`${edge.from}->${edge.to}`) ?? null,
  }));
}

export function WorkspaceUnsysSeedGraph({
  model,
  focusId,
  disabled = false,
  draggableNodes = true,
  pulseHere = false,
  visitedIds = null,
  loadedIds = null,
  visitSequence = null,
  highlightId = null,
  onSelect,
  onHover,
}: {
  model: SessionBranchModel | null;
  focusId: string;
  disabled?: boolean;
  draggableNodes?: boolean;
  /** Learn: the occupied hidden state blinks red. */
  pulseHere?: boolean;
  /** Learn: hidden states already occupied. Yellow diamond stroke. */
  visitedIds?: ReadonlySet<string> | null;
  /** Learn: the loaded focus path. Yellow edges. */
  loadedIds?: ReadonlySet<string> | null;
  /** 1-based walk order on visited hidden states. */
  visitSequence?: ReadonlyMap<string, number> | null;
  /** Visual emphasis without authoring “recommended” leads. */
  highlightId?: string | null;
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [positions, setPositions] = useState<Record<string, AuthorUnsysGraphPoint>>(
    {},
  );
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const dragRef = useRef<{
    kind: "node" | "pan";
    id?: string;
    pointerId: number;
    originX: number;
    originY: number;
    start: AuthorUnsysGraphPoint;
    moved: boolean;
  } | null>(null);
  const ignoreClickRef = useRef(false);
  const positionsRef = useRef(positions);
  positionsRef.current = positions;
  const panRef = useRef(pan);
  panRef.current = pan;
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const measure = () => {
      setSize({
        width: Math.max(1, host.clientWidth),
        height: Math.max(1, host.clientHeight),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!model) {
      setPositions({});
      return;
    }
    if (size.width < 8 || size.height < 8) return;
    setPositions((current) => {
      const missing = model.branches.some((branch) => !current[branch.id]);
      if (!missing) return current;
      return seedAuthorUnsysPositions(model, size.width, size.height, current);
    });
  }, [model, size.height, size.width]);

  const edges = useMemo(() => (model ? pricedEdges(model) : []), [model]);
  const walkedEdges = useMemo(() => walkOverlayEdgeKeys(visitSequence), [visitSequence]);
  const walkOverlay = walkedEdges != null;
  const markedId = String(highlightId || "").trim() || String(focusId || "").trim();
  const restRoot = {
    x: size.width / 2,
    y: size.height / 2,
  };
  const recommendedToId = inspectAuthorUnsysFocus(model, focusId)?.recommendedToId ?? null;

  function clientToGraph(clientX: number, clientY: number): AuthorUnsysGraphPoint {
    const host = hostRef.current;
    if (!host) return restRoot;
    const rect = host.getBoundingClientRect();
    return {
      x: (clientX - rect.left - panRef.current.x) / scaleRef.current,
      y: (clientY - rect.top - panRef.current.y) / scaleRef.current,
    };
  }

  function onBackgroundPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || disabled) return;
    if (
      (event.target as HTMLElement).closest(
        "[data-author-unsys-node], [data-author-unsys-action-lead]",
      )
    ) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      kind: "pan",
      pointerId: event.pointerId,
      originX: event.clientX,
      originY: event.clientY,
      start: { ...panRef.current },
      moved: false,
    };
  }

  function onNodePointerDown(event: PointerEvent<HTMLDivElement>, id: string) {
    if (event.button !== 0 || disabled) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect?.(id);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (!draggableNodes) {
      dragRef.current = {
        kind: "pan",
        pointerId: event.pointerId,
        originX: event.clientX,
        originY: event.clientY,
        start: { ...panRef.current },
        moved: false,
      };
      return;
    }
    const current = positionsRef.current[id] ?? restRoot;
    dragRef.current = {
      kind: "node",
      id,
      pointerId: event.pointerId,
      originX: event.clientX,
      originY: event.clientY,
      start: current,
      moved: false,
    };
  }

  useEffect(() => {
    const onMove = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.originX;
      const dy = event.clientY - drag.originY;
      if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      drag.moved = true;
      event.preventDefault();
      if (drag.kind === "pan") {
        setPan({ x: drag.start.x + dx, y: drag.start.y + dy });
        return;
      }
      if (!drag.id) return;
      const next = {
        x: drag.start.x + dx / scaleRef.current,
        y: drag.start.y + dy / scaleRef.current,
      };
      setPositions((current) => ({ ...current, [drag.id!]: next }));
    };
    const onUp = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      if (drag.moved) ignoreClickRef.current = true;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const onWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const point = clientToGraph(event.clientX, event.clientY);
      const nextScale = clamp(
        scaleRef.current * (event.deltaY < 0 ? 1.08 : 0.92),
        ZOOM_MIN,
        ZOOM_MAX,
      );
      const rect = host.getBoundingClientRect();
      setPan({
        x: event.clientX - rect.left - point.x * nextScale,
        y: event.clientY - rect.top - point.y * nextScale,
      });
      setScale(nextScale);
    };
    host.addEventListener("wheel", onWheel, { passive: false });
    return () => host.removeEventListener("wheel", onWheel);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- pointer drag handler reads refs
  }, []);

  const fine = GRID_FINE * scale;
  const coarse = GRID_COARSE * scale;

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 cursor-grab touch-none overflow-hidden select-none"
      data-author-unsys-graph
      data-author-unsys-graph-infinite=""
      data-learning-model-canvas="2d"
      style={{ overflowAnchor: "none" }}
      onPointerDown={onBackgroundPointerDown}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        data-author-unsys-graph-grid=""
        style={{
          backgroundColor: "#050505",
          backgroundImage: [
            "linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)",
            "linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px)",
            "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)",
            "linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
          ].join(","),
          backgroundSize: `${fine}px ${fine}px, ${fine}px ${fine}px, ${coarse}px ${coarse}px, ${coarse}px ${coarse}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      />
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
        }}
      >
        <svg
          className="pointer-events-none absolute overflow-visible"
          width={1}
          height={1}
          aria-hidden
        >
          <defs>
            <filter
              id="author-unsys-diamond-glow"
              x="-80%"
              y="-80%"
              width="260%"
              height="260%"
            >
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {edges.map((edge) => {
            const from = positions[edge.from] ?? restRoot;
            const to = positions[edge.to] ?? restRoot;
            const fromRadius = graphDiamondRadius(edge.from === model?.rootId);
            const toRadius = graphDiamondRadius(edge.to === model?.rootId);
            const segment = graphDiamondEdge(from, to, fromRadius, toRadius);
            const fromFocus = edge.from === focusId;
            const recommended = fromFocus && edge.to === recommendedToId;
            const onLoaded = Boolean(loadedIds?.has(edge.from) && loadedIds?.has(edge.to));
            const onWalk = Boolean(walkedEdges?.has(`${edge.from}->${edge.to}`));
            const dimWalk = walkOverlay && !onWalk;
            return (
              <line
                key={`${edge.from}-${edge.to}`}
                data-session-unsys-edge-loaded={onLoaded ? "true" : undefined}
                data-knowledge-region-unsys-walk-edge={
                  walkOverlay ? (onWalk ? "true" : "false") : undefined
                }
                x1={segment.x1}
                y1={segment.y1}
                x2={segment.x2}
                y2={segment.y2}
                stroke={
                  recommended
                    ? "#fff"
                    : onWalk || onLoaded
                      ? VISITED_COLOR
                      : model
                        ? authorUnsysRegionColor(model, edge.to)
                        : AUTHOR_UNSYS_ROOT_COLOR
                }
                strokeOpacity={
                  dimWalk
                    ? WALK_EDGE_DIM_OPACITY
                    : fromFocus || recommended || onWalk || onLoaded
                      ? 1
                      : 0.55
                }
                strokeWidth={
                  recommended ? 2.25 : onWalk || onLoaded ? 2 : fromFocus ? 1.75 : 1.2
                }
                strokeLinecap="round"
              />
            );
          })}
          {(model?.branches ?? []).map((branch) => {
            const point = positions[branch.id] ?? restRoot;
            const active = Boolean(markedId) && branch.id === markedId;
            const recommended = branch.id === recommendedToId;
            const sequence = visitSequence?.get(branch.id) ?? null;
            const visited = Boolean(visitedIds?.has(branch.id) || sequence != null);
            const loaded = Boolean(loadedIds?.has(branch.id));
            const color =
              branch.id === model?.rootId
                ? AUTHOR_UNSYS_ROOT_COLOR
                : model
                  ? authorUnsysRegionColor(model, branch.id)
                  : AUTHOR_UNSYS_ROOT_COLOR;
            const radius = graphDiamondRadius(branch.id === model?.rootId);
            const here = pulseHere && active;
            const lit = (active && !pulseHere) || recommended;
            const dimWalk = walkOverlay && !visited && !active;
            const stroke = here ? HERE_COLOR : lit ? "#fff" : visited ? VISITED_COLOR : color;
            return (
              <g
                key={`mark-${branch.id}`}
                opacity={dimWalk ? WALK_DIM_OPACITY : 1}
                data-knowledge-region-unsys-attenuated={
                  walkOverlay ? (dimWalk ? "true" : "false") : undefined
                }
                data-knowledge-region-unsys-focus={
                  visitSequence ? (active ? "true" : "false") : undefined
                }
              >
                <polygon
                  className={here ? "learn-hidden-state-here" : undefined}
                  points={graphDiamondPointsAttr(point, radius + 3.5)}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={lit || visited || here ? 0.35 : 0.18}
                  strokeWidth={here ? 2 : 1}
                />
                <polygon
                  className={here ? "learn-hidden-state-here" : undefined}
                  data-author-unsys-diamond={branch.id}
                  {...(visitedIds || loadedIds || pulseHere
                    ? {
                        "data-learn-hidden-states-node": branch.id,
                        "data-learn-hidden-states-visited": visited ? "true" : undefined,
                        "data-learn-hidden-states-loaded": loaded ? "true" : undefined,
                        "data-learn-hidden-states-focus": active ? "true" : undefined,
                        "data-learn-hidden-states-here": here ? "true" : undefined,
                      }
                    : {})}
                  points={graphDiamondPointsAttr(point, radius)}
                  fill={here ? "#4a0000" : "#050505"}
                  stroke={stroke}
                  strokeWidth={here || lit ? 2 : visited ? 1.8 : 1.35}
                  filter={active && !pulseHere ? "url(#author-unsys-diamond-glow)" : undefined}
                />
              </g>
            );
          })}
        </svg>

        {edges.map((edge) => {
          if (edge.price == null) return null;
          const from = positions[edge.from] ?? restRoot;
          const to = positions[edge.to] ?? restRoot;
          const fromRadius = graphDiamondRadius(edge.from === model?.rootId);
          const toRadius = graphDiamondRadius(edge.to === model?.rootId);
          const segment = graphDiamondEdge(from, to, fromRadius, toRadius);
          const recommended = edge.from === focusId && edge.to === recommendedToId;
          const onWalk = Boolean(walkedEdges?.has(`${edge.from}->${edge.to}`));
          const dimWalk = walkOverlay && !onWalk;
          return (
            <button
              key={`lead-${edge.from}-${edge.to}`}
              type="button"
              data-author-unsys-action-lead={edge.to}
              data-author-unsys-action-lead-child={edge.to}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2 border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]"
              style={{
                left: (segment.x1 + segment.x2) / 2,
                top: (segment.y1 + segment.y2) / 2,
                borderColor: recommended || onWalk ? "#fff" : "rgba(255,255,255,0.35)",
                color: recommended || onWalk ? "#fff" : "#d4d4d4",
                background: "#050505",
                opacity: dimWalk ? WALK_DIM_OPACITY : 1,
              }}
              disabled={disabled}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onSelect?.(edge.to);
              }}
            >
              {edge.price}
            </button>
          );
        })}

        {(model?.branches ?? []).map((branch) => {
          const point = positions[branch.id] ?? restRoot;
          const parentPoint = branch.parentId ? (positions[branch.parentId] ?? restRoot) : null;
          const active = Boolean(markedId) && branch.id === markedId;
          const sequence = visitSequence?.get(branch.id) ?? null;
          const visited = Boolean(visitedIds?.has(branch.id) || sequence != null);
          const here = pulseHere && active;
          const dimWalk = walkOverlay && !visited && !active;
          const color =
            branch.id === model?.rootId
              ? AUTHOR_UNSYS_ROOT_COLOR
              : model
                ? authorUnsysRegionColor(model, branch.id)
                : AUTHOR_UNSYS_ROOT_COLOR;
          const radius = graphDiamondRadius(branch.id === model?.rootId);
          const hit = radius * 2 + 12;
          const dx = parentPoint ? point.x - parentPoint.x : 0;
          const dy = parentPoint ? point.y - parentPoint.y : radius + 16;
          const len = Math.max(1, Math.hypot(dx, dy));
          const labelX = parentPoint ? (dx / len) * (radius + 16) : 0;
          const labelY = parentPoint ? (dy / len) * (radius + 16) : radius + 16;
          return (
            <div
              key={branch.id}
              className="absolute cursor-grab"
              style={{
                left: point.x,
                top: point.y,
                width: hit,
                height: hit,
                transform: "translate(-50%, -50%)",
                zIndex: active ? 6 : walkOverlay && visited ? 4 : 2,
                opacity: dimWalk ? WALK_DIM_OPACITY : 1,
              }}
              data-author-unsys-node={branch.id}
              data-author-unsys-focus={active ? "true" : "false"}
              data-knowledge-region-unsys-node={visitSequence ? branch.id : undefined}
              data-knowledge-region-unsys-visited={
                visitSequence ? (visited ? "true" : "false") : undefined
              }
              data-knowledge-region-unsys-attenuated={
                walkOverlay ? (dimWalk ? "true" : "false") : undefined
              }
              data-knowledge-region-unsys-sequence={
                sequence != null ? String(sequence) : undefined
              }
              data-knowledge-region-unsys-focus={
                visitSequence ? (active ? "true" : "false") : undefined
              }
              onPointerEnter={() => onHover?.(branch.id)}
              onPointerLeave={() => onHover?.(null)}
              onPointerDown={(event) => onNodePointerDown(event, branch.id)}
              onClick={() => {
                if (ignoreClickRef.current) {
                  ignoreClickRef.current = false;
                  return;
                }
                onSelect?.(branch.id);
              }}
            >
              <span
                className="pointer-events-none absolute max-w-[9rem] truncate whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.12em]"
                style={{
                  left: "50%",
                  top: "50%",
                  color: here ? HERE_COLOR : active ? "#fff" : visited ? VISITED_COLOR : color,
                  transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                  textShadow: "0 0 8px #050505, 0 1px 0 #050505",
                }}
              >
                {sequence != null ? `${sequence} · ${branch.title}` : branch.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
