const PLATE =
  "overflow-hidden border-b border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] text-[var(--kr-ink)]";

function Grid({ id }: { id: string }) {
  return (
    <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
      <path
        d="M 16 0 L 0 0 0 16"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="0.6"
      />
    </pattern>
  );
}

export function DemoHubCanvasFigure() {
  return (
    <div className={PLATE} data-demo-hub-figure-canvas="" aria-hidden>
      <svg viewBox="0 0 360 168" className="h-auto w-full" role="img">
        <title>Work canvas board with an instruction card and a thinking path</title>
        <defs>
          <Grid id="demo-hub-canvas-grid" />
        </defs>
        <rect width="360" height="168" fill="var(--kr-plate)" />
        <rect width="360" height="168" fill="url(#demo-hub-canvas-grid)" />
        <rect
          x="18"
          y="22"
          width="92"
          height="108"
          fill="var(--kr-surface)"
          stroke="var(--kr-border-strong)"
          strokeWidth="1"
        />
        <rect x="28" y="34" width="52" height="5" fill="var(--kr-ink)" />
        <rect x="28" y="48" width="72" height="3" fill="var(--kr-ink-muted)" />
        <rect x="28" y="58" width="64" height="3" fill="var(--kr-ink-muted)" />
        <rect x="28" y="68" width="70" height="3" fill="var(--kr-ink-muted)" />
        <rect
          x="28"
          y="88"
          width="72"
          height="26"
          fill="none"
          stroke="var(--kr-border-strong)"
          strokeWidth="1"
        />
        <rect x="36" y="98" width="40" height="3" fill="var(--kr-ink-secondary)" />
        <rect x="36" y="106" width="28" height="3" fill="var(--kr-ink-muted)" />

        <path
          d="M138 118 C168 118 176 78 206 72 C228 68 236 96 262 94 C284 92 292 58 322 52"
          fill="none"
          stroke="var(--kr-accent-primary)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="138" cy="118" r="7" fill="var(--kr-surface)" stroke="var(--kr-ink)" strokeWidth="1.3" />
        <circle cx="176" cy="78" r="5.5" fill="var(--kr-surface)" stroke="var(--kr-ink-muted)" strokeWidth="1.2" />
        <circle cx="206" cy="72" r="8" fill="var(--kr-bar-fill)" stroke="var(--kr-ink)" strokeWidth="1.2" />
        <circle cx="262" cy="94" r="6" fill="var(--kr-surface)" stroke="var(--kr-ink)" strokeWidth="1.2" />
        <circle cx="322" cy="52" r="7" fill="var(--kr-surface)" stroke="var(--kr-accent-primary)" strokeWidth="1.4" />
        <path d="M322 42 V32 M322 32 L317 37 M322 32 L327 37" fill="none" stroke="var(--kr-accent-primary)" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

export function DemoHubEmbeddingsFigure() {
  const clusterA = [
    [72, 58],
    [86, 46],
    [98, 64],
    [78, 76],
    [108, 52],
  ] as const;
  const clusterB = [
    [168, 108],
    [182, 94],
    [196, 118],
    [158, 122],
    [188, 128],
  ] as const;
  const clusterC = [
    [268, 48],
    [284, 38],
    [298, 58],
    [258, 62],
    [310, 44],
  ] as const;
  const reference: readonly [number, number] = [186, 62];
  return (
    <div className={PLATE} data-demo-hub-figure-embeddings="" aria-hidden>
      <svg viewBox="0 0 360 168" className="h-auto w-full" role="img">
        <title>Embeddings space with clusters, a reference point, and distance arcs</title>
        <defs>
          <Grid id="demo-hub-embeddings-grid" />
        </defs>
        <rect width="360" height="168" fill="var(--kr-plate)" />
        <rect width="360" height="168" fill="url(#demo-hub-embeddings-grid)" />
        <path d="M28 140 H332" stroke="var(--kr-border-strong)" strokeWidth="1" />
        <path d="M28 28 V140" stroke="var(--kr-border-strong)" strokeWidth="1" />
        <ellipse
          cx="88"
          cy="60"
          rx="42"
          ry="32"
          fill="var(--kr-bar-fill)"
          fillOpacity="0.08"
          stroke="var(--kr-border)"
          strokeWidth="1"
        />
        <ellipse
          cx="178"
          cy="114"
          rx="40"
          ry="28"
          fill="var(--kr-bar-fill)"
          fillOpacity="0.08"
          stroke="var(--kr-border)"
          strokeWidth="1"
        />
        <ellipse
          cx="284"
          cy="50"
          rx="40"
          ry="30"
          fill="var(--kr-bar-fill)"
          fillOpacity="0.08"
          stroke="var(--kr-border)"
          strokeWidth="1"
        />
        <path
          d="M186 62 L88 60"
          fill="none"
          stroke="var(--kr-accent-primary)"
          strokeWidth="1.1"
          strokeOpacity="0.7"
        />
        <path
          d="M186 62 L178 114"
          fill="none"
          stroke="var(--kr-accent-primary)"
          strokeWidth="1.1"
          strokeOpacity="0.7"
        />
        <path
          d="M186 62 L284 50"
          fill="none"
          stroke="var(--kr-accent-primary)"
          strokeWidth="1.1"
          strokeOpacity="0.55"
          strokeDasharray="3 3"
        />
        <path
          d="M148 62 A38 38 0 0 1 186 100"
          fill="none"
          stroke="var(--kr-ink-muted)"
          strokeWidth="1"
          strokeOpacity="0.85"
        />
        <path
          d="M128 62 A58 58 0 0 1 186 120"
          fill="none"
          stroke="var(--kr-ink-muted)"
          strokeWidth="0.8"
          strokeOpacity="0.55"
        />
        {clusterA.map(([x, y], index) => (
          <circle
            key={`a-${index}`}
            cx={x}
            cy={y}
            r="4.5"
            fill="var(--kr-surface)"
            stroke="var(--kr-ink)"
            strokeWidth="1.1"
          />
        ))}
        {clusterB.map(([x, y], index) => (
          <circle
            key={`b-${index}`}
            cx={x}
            cy={y}
            r="4.5"
            fill="var(--kr-surface)"
            stroke="var(--kr-ink-secondary)"
            strokeWidth="1.1"
          />
        ))}
        {clusterC.map(([x, y], index) => (
          <circle
            key={`c-${index}`}
            cx={x}
            cy={y}
            r="4.5"
            fill="var(--kr-surface)"
            stroke="var(--kr-ink-muted)"
            strokeWidth="1.1"
          />
        ))}
        <circle
          cx={reference[0]}
          cy={reference[1]}
          r="8"
          fill="var(--kr-bar-fill)"
          stroke="var(--kr-ink)"
          strokeWidth="1.3"
        />
        <circle
          cx={reference[0]}
          cy={reference[1]}
          r="13"
          fill="none"
          stroke="var(--kr-accent-primary)"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}

export function DemoHubResultsFigure() {
  const bars = [28, 52, 86, 64, 40, 22];
  const tax = [88, 64, 46, 30];
  return (
    <div className={PLATE} data-demo-hub-figure-results="" aria-hidden>
      <svg viewBox="0 0 360 168" className="h-auto w-full" role="img">
        <title>Group distribution histogram and taxonomy bars</title>
        <rect width="360" height="168" fill="var(--kr-plate)" />
        <path d="M28 132 H176" stroke="var(--kr-border-strong)" strokeWidth="1" />
        <path d="M28 28 V132" stroke="var(--kr-border-strong)" strokeWidth="1" />
        {bars.map((height, index) => {
          const x = 40 + index * 22;
          return (
            <g key={`bin-${index}`}>
              <rect
                x={x}
                y={132 - height}
                width="14"
                height={height}
                fill="var(--kr-bar-track)"
              />
              <rect
                x={x}
                y={132 - height}
                width="14"
                height={height}
                fill="var(--kr-bar-fill)"
                fillOpacity={index === 2 ? 1 : 0.72}
              />
            </g>
          );
        })}
        {tax.map((width, index) => {
          const y = 36 + index * 26;
          return (
            <g key={`tax-${index}`}>
              <rect x="204" y={y} width="8" height="8" fill="var(--kr-ink)" />
              <rect x="218" y={y + 2} width="36" height="3" fill="var(--kr-ink-muted)" />
              <rect
                x="218"
                y={y + 10}
                width="118"
                height="6"
                fill="var(--kr-bar-track)"
              />
              <rect
                x="218"
                y={y + 10}
                width={width}
                height="6"
                fill="var(--kr-bar-fill)"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const LMS_MARKS = [
  { id: "moodle", name: "Moodle", Mark: MoodleMark },
  { id: "canvas", name: "Canvas LMS", Mark: CanvasLmsMark },
  { id: "blackboard", name: "Blackboard", Mark: BlackboardMark },
  { id: "brightspace", name: "Brightspace", Mark: BrightspaceMark },
  { id: "classroom", name: "Google Classroom", Mark: ClassroomMark },
] as const;

function MoodleMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <path
        d="M6 14 L16 8 L26 14 V24 H6 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="miter"
      />
      <path d="M16 8 V4 M16 4 H21" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="21" cy="4" r="1.2" fill="currentColor" />
      <path
        d="M11 22 V16 L16 19.5 L21 16 V22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function CanvasLmsMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M22.5 11.2 A8.2 8.2 0 1 0 22.5 20.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="16" cy="16" r="3.2" fill="currentColor" />
    </svg>
  );
}

function BlackboardMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <rect
        x="5"
        y="5"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <text
        x="16"
        y="21.5"
        textAnchor="middle"
        fill="currentColor"
        fontSize="11"
        fontFamily="ui-serif, Georgia, serif"
      >
        Bb
      </text>
    </svg>
  );
}

const BRIGHTSPACE_PETALS = [
  { cx: 23.2, cy: 16, rotate: 0 },
  { cx: 21.09, cy: 21.09, rotate: 45 },
  { cx: 16, cy: 23.2, rotate: 90 },
  { cx: 10.91, cy: 21.09, rotate: 135 },
  { cx: 8.8, cy: 16, rotate: 180 },
  { cx: 10.91, cy: 10.91, rotate: 225 },
  { cx: 16, cy: 8.8, rotate: 270 },
  { cx: 21.09, cy: 10.91, rotate: 315 },
] as const;

function BrightspaceMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      {BRIGHTSPACE_PETALS.map((petal) => (
        <ellipse
          key={petal.rotate}
          cx={petal.cx}
          cy={petal.cy}
          rx="3.1"
          ry="4.6"
          transform={`rotate(${petal.rotate} ${petal.cx} ${petal.cy})`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      ))}
      <circle cx="16" cy="16" r="2.4" fill="currentColor" />
    </svg>
  );
}

function ClassroomMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <rect
        x="6"
        y="7"
        width="20"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M4 23 H28" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="16" cy="13" r="2.1" fill="currentColor" />
      <path d="M12.5 19 C12.5 16.8 14 16 16 16 C18 16 19.5 16.8 19.5 19" fill="currentColor" />
    </svg>
  );
}

export function DemoHubLmsMarks() {
  return (
    <ul
      className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-y border-[var(--kr-border)] py-5 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5"
      data-demo-hub-lms-marks=""
    >
      {LMS_MARKS.map((item) => (
        <li
          key={item.id}
          className="flex min-w-0 items-center gap-2.5 text-[var(--kr-ink)]"
          data-demo-hub-lms-mark={item.id}
        >
          <item.Mark />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--kr-ink-secondary)]">
            {item.name}
          </span>
        </li>
      ))}
    </ul>
  );
}
