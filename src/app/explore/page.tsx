"use client";

import { useQuery } from "@tanstack/react-query";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { NftCard } from "@/components/nft-card";
import { fetchJson } from "@/lib/fetchers";
import { sortNfts, type SortKey } from "@/lib/sort";
import type { Collection, Nft } from "@/lib/types";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "popular", label: "Most liked" },
  { key: "price-asc", label: "Price: low → high" },
  { key: "price-desc", label: "Price: high → low" },
];

export default function ExplorePage() {
  return (
    <Suspense>
      <ExploreContent />
    </Suspense>
  );
}

function ExploreContent() {
  const searchParams = useSearchParams();
  const initialCollection = searchParams.get("collection");

  const [query, setQuery] = useState("");
  const [collectionId, setCollectionId] = useState<string | null>(
    initialCollection
  );
  const [sort, setSort] = useState<SortKey>("newest");
  const [onlyListed, setOnlyListed] = useState(false);

  const nftsQuery = useQuery({
    queryKey: ["nfts"],
    queryFn: () => fetchJson<Nft[]>("/api/nfts"),
    staleTime: 30_000,
  });
  const collectionsQuery = useQuery({
    queryKey: ["collections"],
    queryFn: () => fetchJson<Collection[]>("/api/collections"),
    staleTime: 60_000,
  });

  const all = nftsQuery.data ?? [];
  const collections = collectionsQuery.data ?? [];

  const results = useMemo(() => {
    let list = all;
    if (collectionId) list = list.filter((n) => n.collectionId === collectionId);
    if (onlyListed) list = list.filter((n) => n.price != null);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          n.creator.name.toLowerCase().includes(q)
      );
    }
    return sortNfts(list, sort);
  }, [all, collectionId, onlyListed, query, sort]);

  const inputCls =
    "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none transition focus:border-accent/60";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tight">Explore</h1>
          <p className="mt-2 text-muted">
            {nftsQuery.isLoading
              ? "Reading the collection…"
              : `${results.length} live ${results.length === 1 ? "render" : "renders"} · every piece is 1/1`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="glass flex items-center gap-2 rounded-full px-4 py-2.5">
            <svg
              width="15" height="15" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" className="text-muted" aria-hidden
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search art or artist…"
              className="w-48 bg-transparent text-sm outline-none placeholder:text-muted"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="glass rounded-full px-4 py-2.5 text-sm font-medium outline-none [&>option]:bg-surface"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => setOnlyListed((v) => !v)}
            className={`rounded-full px-4 py-2.5 text-sm font-medium transition ${
              onlyListed
                ? "bg-accent text-white"
                : "glass text-muted hover:text-foreground"
            }`}
          >
            For sale
          </button>
        </div>
      </header>

      {/* collection chips */}
      {collections.length > 0 && (
        <div className="no-scrollbar mt-8 flex gap-3 overflow-x-auto pb-1">
          <button
            onClick={() => setCollectionId(null)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
              collectionId === null
                ? "bg-foreground text-background"
                : "glass text-muted hover:text-foreground"
            }`}
          >
            All collections
          </button>
          {collections.map((c) => (
            <button
              key={c.id}
              onClick={() => setCollectionId(c.id === collectionId ? null : c.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                collectionId === c.id
                  ? "bg-foreground text-background"
                  : "glass text-muted hover:text-foreground"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: `linear-gradient(135deg, ${c.palette[0]}, ${c.palette[2]})` }}
              />
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* states */}
      {nftsQuery.isLoading ? (
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : nftsQuery.isError ? (
        <div className="mt-24 text-center">
          <p className="text-xl font-semibold">Couldn&apos;t read the collection.</p>
          <p className="mt-2 text-muted">{(nftsQuery.error as Error).message}</p>
          <button
            onClick={() => nftsQuery.refetch()}
            className="mt-6 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Retry
          </button>
        </div>
      ) : results.length > 0 ? (
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((nft) => (
            <NftCard key={nft.id} nft={nft} />
          ))}
        </div>
      ) : (
        <div className="mt-24 text-center">
          <p className="text-xl font-semibold">Nothing renders here.</p>
          <p className="mt-2 text-muted">
            Try a different search, or clear the filters.
          </p>
          <button
            onClick={() => {
              setQuery("");
              setCollectionId(null);
              setOnlyListed(false);
            }}
            className="mt-6 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}
