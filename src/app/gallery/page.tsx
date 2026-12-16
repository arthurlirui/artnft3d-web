"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { fetchJson } from "@/lib/fetchers";
import type { Nft } from "@/lib/types";
import type { GalleryItem } from "@/components/three/gallery-scene";

const GalleryScene = dynamic(
  () => import("@/components/three/gallery-scene"),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-accent/10 via-surface-2 to-accent-2/10" />
    ),
  }
);

export default function GalleryPage() {
  const nftsQuery = useQuery({
    queryKey: ["nfts"],
    queryFn: () => fetchJson<Nft[]>("/api/nfts"),
    staleTime: 30_000,
  });

  const items: GalleryItem[] = useMemo(
    () =>
      (nftsQuery.data ?? []).slice(0, 8).map((n) => ({
        id: n.id,
        name: n.name,
        style: n.style,
      })),
    [nftsQuery.data]
  );

  if (nftsQuery.isError) {
    return (
      <div className="grid min-h-[60vh] place-items-center px-4 text-center">
        <div>
          <p className="text-xl font-semibold">Couldn&apos;t read the collection.</p>
          <p className="mt-2 text-muted">{(nftsQuery.error as Error).message}</p>
          <button
            onClick={() => nftsQuery.refetch()}
            className="mt-6 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full overflow-hidden">
      {items.length > 0 && <GalleryScene items={items} />}

      {/* HUD overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6">
        <div className="glass pointer-events-auto rounded-2xl px-5 py-4">
          <h1 className="text-lg font-bold">The Vault Room</h1>
          <p className="mt-1 text-xs text-muted">
            {nftsQuery.isLoading
              ? "Hanging the frames…"
              : items.length < 8
                ? `${items.length} ${items.length === 1 ? "piece" : "pieces"} on display · drag to look · click to view`
                : "Drag to look around · scroll to move · click a piece to view it"}
          </p>
        </div>
        <div className="glass pointer-events-auto hidden max-w-xs rounded-2xl p-4 text-xs leading-relaxed text-muted sm:block">
          Every frame is a live render of a real token — what you see is what
          the collector owns.
        </div>
      </div>

      {/* quick jump chips */}
      {items.length > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-6">
          <div className="glass no-scrollbar pointer-events-auto flex max-w-full gap-2 overflow-x-auto rounded-full p-1.5">
            {items.map((item) => (
              <Link
                key={item.id}
                href={`/asset/${item.id}`}
                className="flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium text-muted transition hover:bg-white/8 hover:text-foreground"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: item.style.palette[0] }}
                />
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
