import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ArtworkViewer } from "@/components/artwork-viewer";
import { BuyPanel } from "@/components/buy-panel";
import { NftCard } from "@/components/nft-card";
import { TimeAgo } from "@/components/time-ago";
import {
  getActivity,
  getNftById,
  getRelatedNfts,
} from "@/lib/marketplace";
import { formatCompact, formatEth, truncateAddress } from "@/lib/format";
import {
  MARKETPLACE_CONTRACT_ADDRESS,
  isLiveMode,
} from "@/lib/config";
import { nfts as mockNfts } from "@/lib/mock-data";

/**
 * Allow blocking (request-time) rendering: live mode reads the chain before
 * responding. In demo mode there is no dynamic access, so the page still
 * prerenders statically.
 */
export const instant = false;

/**
 * Demo mode prerenders the mock catalog. Live mode must return at least one
 * param (a Cache Components constraint) — the placeholder route renders at
 * request time with real chain data, like every other token id.
 */
export function generateStaticParams() {
  if (isLiveMode()) return [{ id: "0" }];
  return mockNfts.map((n) => ({ id: n.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const nft = await getNftById(id);
  return { title: nft ? nft.name : "Not found" };
}

export default async function AssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (isLiveMode()) await connection(); // chain reads must happen per request
  const nft = await getNftById(id);
  if (!nft) notFound();

  const [related, allActivity] = await Promise.all([
    getRelatedNfts(nft, 4),
    getActivity(30),
  ]);
  const provenance = allActivity.filter((a) => a.nftId === nft.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav className="flex items-center gap-2 text-sm text-muted">
        <Link href="/explore" className="transition hover:text-foreground">
          Explore
        </Link>
        <span>/</span>
        <Link
          href={`/explore?collection=${nft.collectionId}`}
          className="transition hover:text-foreground"
        >
          {nft.collectionName}
        </Link>
        <span>/</span>
        <span className="text-foreground">{nft.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        {/* -------- 3D viewer -------- */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ArtworkViewer
            style={nft.style}
            interactive
            autoRotate
            className="aspect-square overflow-hidden rounded-3xl border border-border"
          />
          <p className="mt-3 text-center text-xs text-muted">
            Drag to orbit · scroll to zoom — this is a live 3D render, not an image
          </p>
        </div>

        {/* -------- info column -------- */}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-accent-3">
            {nft.collectionName}
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">{nft.name}</h1>

          <div className="mt-5 flex flex-wrap gap-6 text-sm">
            <div className="flex items-center gap-3">
              <span
                className="grid h-10 w-10 place-items-center rounded-full font-bold text-black"
                style={{ background: `hsl(${nft.creator.avatarHue} 80% 65%)` }}
              >
                {nft.creator.name[0]}
              </span>
              <div>
                <p className="text-xs text-muted">Creator</p>
                <p className="font-semibold">
                  {nft.creator.name}{" "}
                  {nft.creator.verified && (
                    <span className="text-accent-3" title="Verified">✓</span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span
                className="grid h-10 w-10 place-items-center rounded-full font-bold text-black"
                style={{ background: `hsl(${nft.owner.avatarHue} 70% 60%)` }}
              >
                {nft.owner.name[0]}
              </span>
              <div>
                <p className="text-xs text-muted">Owner</p>
                <p className="font-semibold">{nft.owner.name}</p>
              </div>
            </div>
            {(nft.likes > 0 || nft.views > 0) && (
              <div className="flex items-center gap-2 text-muted">
                {nft.likes > 0 && <span>♥ {formatCompact(nft.likes)}</span>}
                {nft.views > 0 && (
                  <>
                    <span>·</span>
                    <span>{formatCompact(nft.views)} views</span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="mt-7">
            {nft.price != null ? (
              <BuyPanel
                price={nft.price}
                nftId={nft.id}
                nftName={nft.name}
              />
            ) : (
              <div className="glass rounded-2xl p-5">
                <p className="text-xs uppercase tracking-wider text-muted">
                  Status
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {isLiveMode() ? "Not listed on-chain" : "Vault piece — not listed"}
                </p>
                <p className="mt-2 text-sm text-muted">
                  The owner isn&apos;t selling right now. Watch the activity
                  feed and be first when it drops.
                </p>
              </div>
            )}
          </div>

          {/* description */}
          {nft.description && (
            <section className="mt-8">
              <h2 className="text-lg font-bold">About this piece</h2>
              <p className="mt-3 leading-relaxed text-muted">{nft.description}</p>
            </section>
          )}

          {/* attributes */}
          <section className="mt-8">
            <h2 className="text-lg font-bold">Attributes</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {nft.attributes.map((attr) => (
                <div
                  key={attr.trait}
                  className="rounded-xl border border-border bg-surface p-3 text-center"
                >
                  <p className="text-[11px] uppercase tracking-wide text-muted">
                    {attr.trait}
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold text-accent-3">
                    {attr.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* provenance */}
          {provenance.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-bold">Provenance</h2>
              <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-surface">
                {provenance.map((a) => (
                  <li key={a.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <span>
                      <span className="font-semibold capitalize">{a.type}</span>
                      {" "}by {a.actor}
                    </span>
                    <span className="text-muted">
                      {a.amount != null ? formatEth(a.amount) : ""}{" "}
                      <TimeAgo iso={a.at} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* chain details */}
          <section className="mt-8 rounded-2xl border border-border bg-surface p-5 text-sm">
            <h2 className="text-lg font-bold">Chain details</h2>
            <dl className="mt-3 space-y-2 text-muted">
              <div className="flex justify-between gap-4">
                <dt>Token ID</dt>
                <dd className="font-mono text-foreground">#{nft.tokenId}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Standard</dt>
                <dd className="text-foreground">ERC-721 · 1/1 · ERC-2981 royalties</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Contract</dt>
                <dd className="font-mono text-foreground">
                  {truncateAddress(MARKETPLACE_CONTRACT_ADDRESS, 6)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Minted</dt>
                <dd className="text-foreground">
                  {+new Date(nft.createdAt) > 0 ? (
                    <TimeAgo iso={nft.createdAt} />
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      {/* -------- related -------- */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">More from the scene</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((n) => (
              <NftCard key={n.id} nft={n} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
