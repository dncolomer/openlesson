"use client";

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function Geometry({ variant }: { variant: number }) {
  const ink = "currentColor";
  if (variant === 1) {
    return <polygon points="16,4 28,16 16,28 4,16" fill={ink} opacity="0.88" />;
  }
  if (variant === 2) {
    return (
      <>
        <circle cx="16" cy="16" r="10" fill="none" stroke={ink} strokeWidth="2.2" />
        <circle cx="16" cy="16" r="5" fill={ink} />
      </>
    );
  }
  if (variant === 3) {
    return <polygon points="16,5 27,26 5,26" fill={ink} opacity="0.9" />;
  }
  if (variant === 4) {
    return (
      <>
        <path d="M6 16a10 10 0 0 1 20 0H6Z" fill={ink} />
        <circle cx="16" cy="16" r="10" fill="none" stroke={ink} strokeWidth="1.8" />
      </>
    );
  }
  if (variant === 5) {
    return (
      <>
        <rect x="14" y="5" width="4" height="22" rx="0.5" fill={ink} />
        <rect x="5" y="14" width="22" height="4" rx="0.5" fill={ink} />
      </>
    );
  }
  if (variant === 6) {
    return <polygon points="16,4 26,10 26,22 16,28 6,22 6,10" fill={ink} opacity="0.9" />;
  }
  if (variant === 7) {
    return (
      <>
        <rect x="6" y="8" width="5" height="16" fill={ink} />
        <rect x="13.5" y="5" width="5" height="22" fill={ink} opacity="0.7" />
        <rect x="21" y="10" width="5" height="12" fill={ink} />
      </>
    );
  }
  return (
    <>
      <circle cx="16" cy="12" r="6" fill={ink} />
      <rect x="7" y="19" width="18" height="7" rx="3.5" fill={ink} opacity="0.85" />
    </>
  );
}

export function PersonAvatar({
  personId,
  label,
  size = 32,
}: {
  personId: string;
  label: string;
  size?: number;
}) {
  const seed = hashSeed(`${personId}:${label}`);
  const variant = seed % 8;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="shrink-0 rounded-full"
      style={{
        background: "var(--kr-surface-subtle)",
        color: "var(--kr-ink)",
        border: "1px solid var(--kr-border-strong)",
      }}
      role="img"
      aria-hidden
      data-person-avatar={personId}
      data-person-avatar-variant={variant}
    >
      <title>{label}</title>
      <Geometry variant={variant} />
    </svg>
  );
}
