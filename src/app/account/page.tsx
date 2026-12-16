"use client";

import Link from "next/link";
import { useAccount, useBalance } from "wagmi";
import { formatUnits } from "viem";
import { useQuery } from "@tanstack/react-query";
import { NftCard } from "@/components/nft-card";
import { TimeAgo } from "@/components/time-ago";
import { fetchJson } from "@/lib/fetchers";
import { formatEth, truncateAddress } from "@/lib/format";
import { DEMO_MODE } from "@/lib/config";
import type { Activity, Nft } from "@/lib/types";

export default function AccountPage() {
  const { address, isConnected, chain } = useAccount();
  const { data: balance } = useBalance({ address });

  const { data, isLoading } = useQuery({
    queryKey: ["activity", address],
    queryFn: () =>
      fetchJson<{ activity: Activity[]; owned: Nft[] }>(
        address ? `/api/activity?address=${address}` : "/api/activity"
      ),
    staleTime: 30_000,
  });

  if (!isConnected) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-32 text-center">
        <div className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-accent to-accent-2 text-3xl font-black text-white">
          3D
        </div>
        <h1 className="mt-6 text-3xl font-black tracking-tight">
          Your wallet is your gallery
        </h1>
        <p className="mt-3 text-muted">
          Connect an injected wallet (MetaMask, Rabby, Brave…) to see your
          collection, offers and activity.
        </p>
        <p className="mt-6 rounded-full border border-border px-4 py-1.5 text-xs text-muted">
          {DEMO_MODE
            ? "Demo mode — testnet wallets work exactly like mainnet ones here"
            : "Reading ownership directly from the chain"}
        </p>
      </div>
    );
  }

  const holdings = data?.owned ?? [];
  const activity = data?.activity ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      {/* profile header */}
      <header className="glass flex flex-wrap items-center gap-6 rounded-3xl p-7">
        <div
          className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl text-3xl font-black text-black"
          style={{
            background: `conic-gradient(from 180deg, hsl(${(address?.charCodeAt(2) ?? 0) * 7 % 360} 80% 60%), #d946ef, #22d3ee)`,
          }}
        >
          {address?.[2]?.toUpperCase() ?? "?"}
        </div>
        <div className="min-w-0">
          <h1 className="truncate font-mono text-2xl font-bold">
            {truncateAddress(address, 6)}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {chain?.name ?? "Unknown network"} ·{" "}
            {balance
              ? `${Number(formatUnits(balance.value, balance.decimals)).toFixed(4)} ${balance.symbol}`
              : "…"}
          </p>
        </div>
        <div className="ml-auto grid grid-cols-3 gap-8 text-center">
          {[
            { label: "Pieces", value: String(holdings.length) },
            {
              label: "Est. value",
              value: formatEth(
                holdings.reduce((acc, n) => acc + (n.price ?? 0), 0)
              ).replace(" ETH", ""),
              suffix: " ETH",
            },
            { label: "Listed", value: String(holdings.filter((n) => n.price != null).length) },
          ].map((s) => (
            <div key={s.label}>
              <p className="font-mono text-xl font-bold">
                {s.value}
                {"suffix" in s ? s.suffix : ""}
              </p>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </header>

      {DEMO_MODE && holdings.length > 0 && (
        <p className="mt-4 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted">
          Demo mode: the holdings below are sampled from the marketplace
          catalog for this address. In live mode this list is read directly
          from on-chain ownership.
        </p>
      )}

      {/* holdings */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold tracking-tight">Your collection</h2>
        {isLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
            ))}
          </div>
        ) : holdings.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {holdings.map((n) => (
              <NftCard key={n.id} nft={n} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-border p-14 text-center">
            <p className="font-semibold">
              {DEMO_MODE
                ? "No pieces sampled for this address yet"
                : "This wallet doesn't own any pieces on the contract yet"}
            </p>
            <p className="mt-1 text-sm text-muted">
              Head to the market — your first sculpture is waiting.
            </p>
            <Link
              href="/explore"
              className="mt-5 inline-block rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Explore the Market
            </Link>
          </div>
        )}
      </section>

      {/* activity */}
      <section className="mt-14">
        <h2 className="text-2xl font-bold tracking-tight">Recent activity</h2>
        {activity.length > 0 ? (
          <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-surface">
            {activity.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
                <Link
                  href={`/asset/${a.nftId}`}
                  className="min-w-0 flex-1 truncate transition hover:text-accent-3"
                >
                  <span className="font-semibold capitalize">{a.type}</span>
                  <span className="text-muted"> · </span>
                  {a.nftName}
                  <span className="text-muted"> — {a.actor}</span>
                </Link>
                <span className="shrink-0 font-mono text-muted">
                  {a.amount != null ? `${a.amount} ETH · ` : ""}
                  <TimeAgo iso={a.at} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted">
            No activity yet — mints, listings and sales will appear here.
          </p>
        )}
      </section>
    </div>
  );
}
