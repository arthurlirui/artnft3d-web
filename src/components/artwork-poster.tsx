import type { ArtworkShape, ArtworkStyle } from "@/lib/types";

/**
 * Lightweight 2D poster rendered from the same style recipe as the 3D scene.
 * Used in card grids (cheap) so WebGL canvases are reserved for the hero,
 * detail view and gallery.
 */
export function ArtworkPoster({
  style,
  className,
}: {
  style: ArtworkStyle;
  className?: string;
}) {
  const [p, s, a] = style.palette;
  const gradId = `pg-${style.seed}`;

  return (
    <div
      className={`relative overflow-hidden ${className ?? ""}`}
      style={{
        background: `radial-gradient(120% 110% at 22% 0%, ${p}66 0%, ${s}3d 45%, #07070e 100%)`,
      }}
    >
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p} />
            <stop offset="55%" stopColor={s} />
            <stop offset="100%" stopColor={a} />
          </linearGradient>
        </defs>
        {renderShape(style.shape, `url(#${gradId})`, a)}
      </svg>
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(75% 55% at 50% 115%, ${a}2e, transparent 70%)`,
        }}
      />
    </div>
  );
}

function renderShape(shape: ArtworkShape, fill: string, accent: string) {
  switch (shape) {
    case "torusKnot":
      return (
        <g fill="none" stroke={fill} strokeWidth="11" strokeLinecap="round">
          <circle cx="100" cy="100" r="42" />
          <ellipse cx="100" cy="100" rx="76" ry="30" transform="rotate(58 100 100)" />
          <ellipse cx="100" cy="100" rx="76" ry="30" transform="rotate(-58 100 100)" />
        </g>
      );
    case "crystal":
      return (
        <g>
          <polygon points="100,28 148,100 100,172 52,100" fill={fill} opacity="0.9" />
          <line x1="100" y1="28" x2="100" y2="172" stroke={accent} strokeWidth="3" opacity="0.7" />
        </g>
      );
    case "shard":
      return (
        <g>
          <polygon points="100,22 140,90 118,178 74,166 62,86" fill={fill} opacity="0.92" />
          <polyline points="100,22 118,178" fill="none" stroke={accent} strokeWidth="3" opacity="0.6" />
        </g>
      );
    case "monolith":
      return (
        <g>
          <rect x="74" y="30" width="52" height="140" rx="8" fill={fill} opacity="0.95" />
          <line x1="100" y1="36" x2="100" y2="164" stroke={accent} strokeWidth="4" opacity="0.85" />
        </g>
      );
    case "helix":
      return (
        <g fill="none" stroke={fill} strokeWidth="12" strokeLinecap="round">
          <path d="M70 30 C 130 55, 130 80, 70 105 C 10 130, 10 155, 70 180" />
          <path d="M130 30 C 70 55, 70 80, 130 105 C 190 130, 190 155, 130 180" opacity="0.55" />
        </g>
      );
    case "orb":
    default:
      return (
        <g>
          <circle cx="100" cy="100" r="62" fill={fill} opacity="0.9" />
          <circle cx="78" cy="78" r="18" fill="#ffffff" opacity="0.28" />
          <circle cx="100" cy="100" r="62" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.7" />
        </g>
      );
  }
}
