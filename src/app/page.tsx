import Link from "next/link";
import { connection } from "next/server";
import { HeroSection } from "@/components/home/hero-section";
import { ActivityTicker } from "@/components/home/activity-ticker";
import { TopCreators } from "@/components/home/top-creators";
import { NftCard } from "@/components/nft-card";
import { CollectionCard } from "@/components/collection-card";
import {
  getFeaturedNfts,
  getMarketStats,
  getTrendingCollections,
} from "@/lib/marketplace";
import { isLiveMode } from "@/lib/config";
import { SITE_NAME } from "@/lib/config";

/**
 * Allow blocking (request-time) rendering: live mode reads the chain before
 * responding. In demo mode there is no dynamic access, so the page still
 * prerenders statically.
 */
export const instant = false;

export default async function Home() {
  // In live mode the chain must be read at request time, not build time.
  if (isLiveMode()) await connection();

  const [featured, trending, stats] = await Promise.all([
    getFeaturedNfts(8),
    getTrendingCollections(),
    getMarketStats(),
  ]);

  return (
    <>
      <HeroSection stats={stats} />
      <ActivityTicker />

      {/* ---------------- Featured drops ---------------- */}
      {featured.length > 0 && (
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Featured drops</h2>
            <p className="mt-2 text-muted">
              The pieces collectors can&apos;t stop orbiting this week.
            </p>
          </div>
          <Link
            href="/explore"
            className="hidden shrink-0 text-sm font-semibold text-accent-3 transition hover:opacity-80 sm:block"
          >
            View all →
          </Link>
        </div>

        <div className="no-scrollbar mt-8 flex snap-x gap-5 overflow-x-auto pb-2">
          {featured.map((nft) => (
            <div key={nft.id} className="w-64 shrink-0 snap-start">
              <NftCard nft={nft} />
            </div>
          ))}
        </div>
      </section>
      )}

      {/* ---------------- Trending collections ---------------- */}
      {trending.length > 0 && (
      <section className="border-t border-border/60 bg-surface/30 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">
                Trending collections
              </h2>
              <p className="mt-2 text-muted">
                Four studios. Four material philosophies. Zero static images.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trending.map((c) => (
              <CollectionCard key={c.id} collection={c} />
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ---------------- Top creators ---------------- */}
      <TopCreators />

      {/* ---------------- How it works ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          How {SITE_NAME} works
        </h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Connect your wallet",
              body: "MetaMask or any injected wallet. Your address is your gallery key — no accounts, no passwords.",
            },
            {
              step: "02",
              title: "Walk the gallery",
              body: "Every listing is a live 3D render. Orbit it, zoom into the material, see how light plays before you bid.",
            },
            {
              step: "03",
              title: "Mint & own on-chain",
              body: "Buy or mint as a 1/1 ERC-721 with built-in creator royalties. The render script travels with the token, forever.",
            },
          ].map((s) => (
            <div
              key={s.step}
              className="card-hover rounded-2xl border border-border bg-surface p-7"
            >
              <span className="text-gradient text-4xl font-black">{s.step}</span>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="px-4 pb-24 sm:px-6">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent/25 via-surface to-accent-2/20 px-8 py-16 text-center">
          <div className="bg-grid absolute inset-0 opacity-40" />
          <div className="relative">
            <h2 className="text-4xl font-black tracking-tight">
              Your sculpture deserves <span className="text-gradient">a room</span>.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted">
              Mint your first 3D piece in under two minutes. In demo mode you
              can try the full flow right now — no funds, no gas, no risk.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/create"
                className="rounded-full bg-gradient-to-r from-accent to-accent-2 px-7 py-3.5 font-semibold text-white shadow-xl shadow-accent/30 transition hover:opacity-90"
              >
                Start Creating
              </Link>
              <Link
                href="/gallery"
                className="glass rounded-full px-7 py-3.5 font-semibold transition hover:border-accent/50"
              >
                Take the Gallery Tour
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
