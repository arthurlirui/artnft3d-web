import Link from "next/link";
import { SITE_NAME } from "@/lib/config";

export default function NotFound() {
  return (
    <div className="relative grid min-h-[80vh] place-items-center overflow-hidden px-4">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_40%,transparent_0%,#07070e_100%)]" />

      <div className="relative text-center">
        <p className="text-gradient text-8xl font-black tracking-tighter sm:text-9xl">
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
          This sculpture doesn&apos;t exist <span className="text-gradient">yet</span>.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          The token you&apos;re looking for hasn&apos;t been minted, or it orbits
          in a gallery you can&apos;t reach from here.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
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
            Enter 3D Gallery
          </Link>
          <Link
            href="/create"
            className="glass rounded-full px-7 py-3.5 font-semibold transition hover:border-accent/50"
          >
            Mint Something New
          </Link>
        </div>

        <p className="mt-12 text-xs text-muted">
          © 2026 {SITE_NAME}. Every render belongs to its collector.
        </p>
      </div>
    </div>
  );
}
