"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { truncateAddress } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface AlchemyNft {
  contract: string;
  symbol: string;
  collectionName: string | null;
  media: string;
  verified: string | undefined;
  tokenType: string;
  tokenId: string;
  title: string;
  description: string;
  format: string;
}

type FetchMethod = "wallet" | "collection" | "connectedWallet";

const CHAINS = [
  { value: "ETH_MAINNET", label: "Ethereum" },
  { value: "MATIC_MAINNET", label: "Polygon" },
  { value: "ETH_SEPOLIA", label: "Sepolia" },
  { value: "MATIC_AMOY", label: "Amoy" },
];

const DEFAULT_WALLET = "vitalik.eth";
const DEFAULT_COLLECTION = "0x8a90CAb2b38dba80c64b7734e58Ee1dB38B8992e"; // BAYC

/* ------------------------------------------------------------------ */
/* NFT Card                                                            */
/* ------------------------------------------------------------------ */

function ChainNftCard({ nft }: { nft: AlchemyNft }) {
  return (
    <div className="card-hover overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="relative aspect-square overflow-hidden bg-surface-2">
        {nft.format === "mp4" ? (
          <video
            src={nft.media}
            controls
            className="h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={nft.media}
            alt={nft.title}
            className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "https://via.placeholder.com/500x500/0d0d1a/8b8b9e?text=No+Image";
            }}
          />
        )}
      </div>

      <div className="p-4">
        <h3 className="truncate font-semibold">{nft.title}</h3>

        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-medium text-muted">
            {nft.symbol}
            {nft.verified === "verified" && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#22d3ee" aria-label="Verified">
                <path d="M12 2l2.4 1.8 3 .2.8 2.9 2.2 2-1.2 2.8.2 3-2.6 1.6L18 21l-3-.6L12 22l-3-1.6-3 .6-.8-2.8L2.6 17l.2-3L1.6 11.2l2.2-2 .8-2.9 3-.2L12 2zm-1.2 13.5l5-5-1.4-1.4-3.6 3.6-1.6-1.6L8 12.5l2.8 3z" />
              </svg>
            )}
          </span>
          <span className="font-mono text-muted">
            {truncateAddress(nft.contract, 4)}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
          {nft.description}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

export default function ExploreChainPage() {
  const { address, isConnected } = useAccount();

  const [fetchMethod, setFetchMethod] = useState<FetchMethod>("wallet");
  const [inputAddress, setInputAddress] = useState(DEFAULT_WALLET);
  const [chain, setChain] = useState("ETH_MAINNET");
  const [spamFilter, setSpamFilter] = useState(true);

  const [nfts, setNfts] = useState<AlchemyNft[] | null>(null);
  const [pageKey, setPageKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function changeFetchMethod(method: FetchMethod) {
    setNfts(null);
    setPageKey(null);
    setError(null);
    switch (method) {
      case "wallet":
        setInputAddress(DEFAULT_WALLET);
        break;
      case "collection":
        setInputAddress(DEFAULT_COLLECTION);
        break;
      case "connectedWallet":
        setInputAddress(address ?? "");
        break;
    }
    setFetchMethod(method);
  }

  async function fetchNFTs(currentPageKey?: string) {
    if (!currentPageKey) setIsLoading(true);
    setError(null);

    const targetAddress =
      fetchMethod === "connectedWallet" ? address : inputAddress;

    if (!targetAddress) {
      setError("No address to search. Connect your wallet or enter an address.");
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/alchemy-nfts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: targetAddress,
          fetchMethod,
          chain,
          pageKey: currentPageKey || null,
          excludeFilter: spamFilter,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch NFTs");
      }

      if (nfts && currentPageKey && data.nfts) {
        setNfts((prev) => [...(prev ?? []), ...data.nfts]);
      } else {
        setNfts(data.nfts);
      }
      setPageKey(data.pageKey ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch NFTs");
      setNfts(null);
    }

    setIsLoading(false);
  }

  // Auto-fetch when fetchMethod or spamFilter changes
  useEffect(() => {
    fetchNFTs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchMethod, spamFilter]);

  const inputCls =
    "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none transition focus:border-accent/60";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-4xl font-black tracking-tight">Explore Chain</h1>
        <p className="mt-2 text-muted">
          Search real NFTs on Ethereum and Polygon by wallet or contract address.
          Powered by Alchemy.
        </p>
      </header>

      {/* Controls */}
      <div className="glass space-y-4 rounded-2xl p-6">
        {/* Fetch method selector */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-muted">Search by</span>
          <div className="flex gap-2">
            {([
              { value: "wallet", label: "Wallet" },
              { value: "collection", label: "Collection" },
              { value: "connectedWallet", label: "Connected Wallet" },
            ] as { value: FetchMethod; label: string }[]).map((opt) => (
              <button
                key={opt.value}
                onClick={() => changeFetchMethod(opt.value)}
                disabled={opt.value === "connectedWallet" && !isConnected}
                className={`rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-40 ${
                  fetchMethod === opt.value
                    ? "bg-accent text-white"
                    : "glass text-muted hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Address input + chain + search */}
        <div className="flex flex-wrap gap-3">
          <input
            value={inputAddress}
            onChange={(e) => setInputAddress(e.target.value)}
            placeholder="Enter wallet address, ENS, or contract address"
            className={`${inputCls} flex-1`}
          />
          <select
            value={chain}
            onChange={(e) => setChain(e.target.value)}
            className={`glass rounded-xl px-4 py-3 text-sm font-medium outline-none [&>option]:bg-surface`}
          >
            {CHAINS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => fetchNFTs()}
            className="rounded-xl bg-gradient-to-r from-accent to-accent-2 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition hover:opacity-90"
          >
            Search
          </button>
        </div>

        {/* Spam filter toggle (wallet mode only) */}
        {fetchMethod !== "collection" && (
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
              <button
                onClick={() => setSpamFilter((v) => !v)}
                className={`relative h-6 w-11 rounded-full transition ${
                  spamFilter ? "bg-accent" : "bg-surface-2"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                    spamFilter ? "left-5" : "left-0.5"
                  }`}
                />
              </button>
              Hide spam
            </label>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="mt-8">
        {isLoading && !nfts && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        )}

        {error && (
          <div className="mt-12 text-center">
            <p className="text-xl font-semibold text-red-400">Search failed</p>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <button
              onClick={() => fetchNFTs()}
              className="mt-6 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !error && nfts && nfts.length === 0 && (
          <div className="mt-24 text-center">
            <p className="text-xl font-semibold">No NFTs found</p>
            <p className="mt-2 text-muted">
              Try a different address or chain.
            </p>
          </div>
        )}

        {!isLoading && !error && nfts && nfts.length > 0 && (
          <>
            <p className="mb-4 text-sm text-muted">
              {nfts.length} {nfts.length === 1 ? "NFT" : "NFTs"} found
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {nfts.map((nft, i) => (
                <ChainNftCard key={`${nft.contract}-${nft.tokenId}-${i}`} nft={nft} />
              ))}
            </div>

            {pageKey && (
              <div className="mt-8 text-center">
                <button
                  onClick={() => fetchNFTs(pageKey)}
                  disabled={isLoading}
                  className="glass rounded-full px-8 py-3 text-sm font-semibold transition hover:border-accent/50 disabled:opacity-50"
                >
                  {isLoading ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </>
        )}

        {!isLoading && !error && !nfts && (
          <div className="mt-24 text-center">
            <p className="text-xl font-semibold">Start your search</p>
            <p className="mt-2 text-muted">
              Enter a wallet address or contract, pick a chain, and hit Search.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
