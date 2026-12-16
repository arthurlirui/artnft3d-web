"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/fetchers";
import { formatEth } from "@/lib/format";
import type { Activity, ActivityType } from "@/lib/types";

const TYPE_STYLES: Record<ActivityType, { label: string; color: string }> = {
  sale: { label: "Sale", color: "text-emerald-400 bg-emerald-500/15" },
  minted: { label: "Minted", color: "text-accent-3 bg-accent-3/15" },
  listed: { label: "Listed", color: "text-violet-300 bg-violet-500/15" },
  offer: { label: "Offer", color: "text-amber-300 bg-amber-500/15" },
  transfer: { label: "Transfer", color: "text-muted bg-white/8" },
};

/**
 * Horizontal marquee of recent marketplace activity. Pure CSS animation
 * (see @keyframes marquee in globals.css); pauses on hover. Fetches
 * /api/activity and renders the latest ~12 events duplicated for a
 * seamless loop.
 */
export function ActivityTicker() {
  const { data } = useQuery({
    queryKey: ["activity"],
    queryFn: () =>
      fetchJson<{ activity: Activity[]; owned: unknown[] }>(
        "/api/activity"
      ),
    staleTime: 30_000,
  });

  const items = (data?.activity ?? []).slice(0, 12);
  if (items.length === 0) return null;

  // duplicate for seamless scroll
  const loop = [...items, ...items];

  return (
    <div className="relative overflow-hidden border-y border-border/60 bg-surface/40 py-3">
      {/* edge fade masks */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-background to-transparent" />

      <div className="marquee-track flex gap-8 whitespace-nowrap hover:[animation-play-state:paused]">
        {loop.map((a, i) => {
          const style = TYPE_STYLES[a.type] ?? TYPE_STYLES.transfer;
          return (
            <Link
              key={`${a.id}-${i}`}
              href={`/asset/${a.nftId}`}
              className="flex shrink-0 items-center gap-3 text-sm transition hover:opacity-80"
            >
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.color}`}
              >
                {style.label}
              </span>
              <span className="font-medium text-foreground">{a.nftName}</span>
              <span className="text-muted">— {a.actor}</span>
              {a.amount != null && (
                <span className="font-mono text-muted">{formatEth(a.amount)}</span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
