"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatedStat } from "@/components/home/animated-stat";

const HeroScene = dynamic(() => import("@/components/three/hero-scene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-accent/10 via-surface to-accent-2/10" />
  ),
});

export interface HeroStats {
  totalVolume: number;
  artworks: number;
  collectors: number;
}

export function HeroSection({ stats }: { stats: HeroStats }) {
  return (
    <section className="relative flex min-h-[92vh] items-center overflow-hidden">
      {/* 3D backdrop */}
      <div className="absolute inset-0">
        <HeroScene />
      </div>

      {/* grid + vignette overlays */}
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_45%,transparent_0%,#07070e_100%)]" />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-24 sm:px-6">
        <div className="max-w-2xl">
          <p className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide text-muted">
            <span className="h-1.5 w-1.5 animate-pulse-glow rounded-full bg-accent-3" />
            Polygon · ERC-721 · 1/1 editions
          </p>

          <h1 className="mt-6 text-5xl font-black leading-[1.04] tracking-tight sm:text-6xl md:text-7xl">
            Collect sculpted light.
            <br />
            <span className="text-gradient">Own the third dimension.</span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            A curated marketplace for real-time 3D art. Walk the gallery,
            orbit every sculpture, and mint pieces that are never a static
            image — they render, live, forever.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/explore"
              className="rounded-full bg-gradient-to-r from-accent to-accent-2 px-7 py-3.5 font-semibold text-white shadow-xl shadow-accent/30 transition hover:opacity-90"
            >
              Explore the Market
            </Link>
            <Link
              href="/gallery"
              className="glass rounded-full px-7 py-3.5 font-semibold transition hover:border-accent/50"
            >
              Enter 3D Gallery →
            </Link>
          </div>

          <dl className="mt-14 grid max-w-lg grid-cols-3 gap-6">
            {[
              { label: "Total volume", node: <AnimatedStat value={stats.totalVolume} suffix=" ETH" /> },
              { label: "Artworks", node: <AnimatedStat value={stats.artworks} /> },
              { label: "Collectors", node: <AnimatedStat value={stats.collectors} /> },
            ].map((s) => (
              <div key={s.label}>
                <dd className="text-2xl font-bold tracking-tight">{s.node}</dd>
                <dt className="mt-1 text-xs uppercase tracking-wider text-muted">
                  {s.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
