"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/fetchers";
import { formatCompact } from "@/lib/format";
import type { Collection, Creator } from "@/lib/types";

/**
 * Derives the top creators by summing volumeTraded across collections per
 * unique creator address, then renders a horizontal scroll of creator
 * spotlight cards. Uses the same hsl(avatarHue) avatar pattern as the
 * asset detail page.
 */
export function TopCreators() {
  const { data } = useQuery({
    queryKey: ["collections"],
    queryFn: () => fetchJson<Collection[]>("/api/collections"),
    staleTime: 60_000,
  });

  if (!data || data.length === 0) return null;

  // aggregate by creator address
  const map = new Map<string, { creator: Creator; volume: number; pieces: number }>();
  for (const c of data) {
    const key = c.creator.address;
    const existing = map.get(key);
    if (existing) {
      existing.volume += c.volumeTraded;
      existing.pieces += c.itemCount;
    } else {
      map.set(key, {
        creator: c.creator,
        volume: c.volumeTraded,
        pieces: c.itemCount,
      });
    }
  }

  const top = [...map.values()]
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 6);

  if (top.length === 0) return null;

  return (
    <section className="border-t border-border/60 bg-surface/30 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              Top creators
            </h2>
            <p className="mt-2 text-muted">
              The studios sculpting the light you collect.
            </p>
          </div>
        </div>

        <div className="no-scrollbar mt-8 flex gap-5 overflow-x-auto pb-2">
          {top.map((entry, i) => {
            const { creator, volume, pieces } = entry;
            return (
              <div
                key={creator.address}
                className="card-hover w-56 shrink-0 rounded-2xl border border-border bg-surface p-5"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-12 w-12 place-items-center rounded-full font-bold text-black"
                    style={{
                      background: `hsl(${creator.avatarHue} 80% 65%)`,
                    }}
                  >
                    {creator.name[0]}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate font-semibold">
                      {creator.name}
                      {creator.verified && (
                        <span
                          className="grid h-4 w-4 place-items-center rounded-full bg-accent-3 text-[9px] font-black text-black"
                          title="Verified"
                        >
                          ✓
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted">#{i + 1} · {pieces} pieces</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted">
                      Volume
                    </p>
                    <p className="font-mono font-medium">
                      {formatCompact(volume)} ETH
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
