/**
 * Reusable loading skeletons using the existing bg-surface + animate-pulse
 * pattern. Used by route-level loading.tsx files so navigation never shows
 * a blank page.
 */

export function CardSkeleton() {
  return (
    <div className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
  );
}

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Hero-height shimmer for the home route's 3D backdrop. */
export function HeroSkeleton() {
  return (
    <section className="relative flex min-h-[92vh] items-center overflow-hidden">
      <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-accent/10 via-surface to-accent-2/10" />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative mx-auto w-full max-w-7xl px-4 py-24 sm:px-6">
        <div className="max-w-2xl">
          <div className="h-8 w-64 animate-pulse rounded-full bg-surface-2" />
          <div className="mt-6 h-20 w-full animate-pulse rounded-2xl bg-surface-2" />
          <div className="mt-6 h-20 w-2/3 animate-pulse rounded-2xl bg-surface-2" />
          <div className="mt-6 h-6 w-full max-w-lg animate-pulse rounded-xl bg-surface-2/70" />
          <div className="mt-9 flex gap-4">
            <div className="h-12 w-44 animate-pulse rounded-full bg-surface-2" />
            <div className="h-12 w-44 animate-pulse rounded-full bg-surface-2" />
          </div>
          <div className="mt-14 flex gap-12">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i}>
                <div className="h-8 w-20 animate-pulse rounded-lg bg-surface-2" />
                <div className="mt-2 h-3 w-16 animate-pulse rounded bg-surface-2/60" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Detail page: two-column layout with a large square + info column. */
export function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="h-5 w-48 animate-pulse rounded bg-surface-2/60" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="aspect-square animate-pulse rounded-3xl border border-border bg-surface" />
        <div className="space-y-5">
          <div className="h-5 w-32 animate-pulse rounded bg-surface-2/60" />
          <div className="h-12 w-2/3 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-24 w-full animate-pulse rounded-2xl bg-surface" />
          <div className="h-20 w-full animate-pulse rounded-2xl bg-surface" />
          <div className="h-16 w-full animate-pulse rounded-2xl bg-surface" />
        </div>
      </div>
    </div>
  );
}
