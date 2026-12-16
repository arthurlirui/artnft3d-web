/**
 * Lightweight gradient shimmer shown while an R3F <Canvas> boots.
 * Reuses the design-system accent tokens so it matches the site palette.
 * Far cheaper than a WebGL fallback canvas.
 */
export function CanvasLoader({ className }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-surface ${className ?? ""}`}
      aria-hidden
    >
      <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-accent/15 via-surface-2 to-accent-2/12" />
      <div className="bg-grid absolute inset-0 opacity-30" />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="flex items-center gap-3">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <span className="text-xs font-medium text-muted">Rendering scene…</span>
        </div>
      </div>
    </div>
  );
}
