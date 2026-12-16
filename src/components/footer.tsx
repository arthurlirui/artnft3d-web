import Link from "next/link";
import {
  MARKETPLACE_CONTRACT_ADDRESS,
  SITE_NAME,
  TARGET_CHAIN_ID,
  isLiveMode,
} from "@/lib/config";
import { truncateAddress } from "@/lib/format";

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-surface/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-sm font-black text-white">
              3D
            </span>
            <span className="text-lg font-extrabold">{SITE_NAME}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            A curated marketplace for sculptural, real-time 3D art. Every piece
            is a living render — minted on-chain, owned forever.
          </p>
          <p className="mt-6 text-xs text-muted">
            Contract:{" "}
            <span className="font-mono text-muted/80">
              {MARKETPLACE_CONTRACT_ADDRESS ===
              "0x0000000000000000000000000000000000000000"
                ? "not deployed"
                : truncateAddress(MARKETPLACE_CONTRACT_ADDRESS, 6)}
            </span>
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">
            Marketplace
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li><Link href="/explore" className="transition hover:text-foreground">Explore Art</Link></li>
            <li><Link href="/gallery" className="transition hover:text-foreground">3D Gallery</Link></li>
            <li><Link href="/create" className="transition hover:text-foreground">Create / Mint</Link></li>
            <li><Link href="/account" className="transition hover:text-foreground">My Account</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">
            Resources
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li><a href="https://github.com/arthurlirui/artnft3d" target="_blank" rel="noopener noreferrer" className="transition hover:text-foreground">Documentation</a></li>
            <li><Link href="/create" className="transition hover:text-foreground">Creator Guide</Link></li>
            <li><a href="https://eips.ethereum.org/EIPS/eip-2981" target="_blank" rel="noopener noreferrer" className="transition hover:text-foreground">Royalty Standard (ERC-2981)</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-muted sm:flex-row sm:px-6">
          <p>© 2026 {SITE_NAME}. All renders belong to their collectors.</p>
          <p
            className={`rounded-full border px-3 py-1 ${
              isLiveMode()
                ? "border-emerald-500/40 text-emerald-400"
                : "border-border text-muted"
            }`}
          >
            {isLiveMode()
              ? `Live mode — reading from chain ${TARGET_CHAIN_ID}`
              : "Demo mode — no real transactions are broadcast"}
          </p>
        </div>
      </div>
    </footer>
  );
}
