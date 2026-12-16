import Link from "next/link";
import { ArtworkPoster } from "@/components/artwork-poster";
import { formatCompact, formatEth } from "@/lib/format";
import type { Nft } from "@/lib/types";

export function NftCard({ nft }: { nft: Nft }) {
  return (
    <Link
      href={`/asset/${nft.id}`}
      className="card-hover group block overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <div className="relative aspect-square overflow-hidden">
        <ArtworkPoster
          style={nft.style}
          className="h-full w-full transition-transform duration-700 group-hover:scale-[1.06]"
        />
        {nft.price == null && (
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white/90 backdrop-blur">
            Vault
          </span>
        )}
      </div>

      <div className="p-4">
        <h3 className="truncate font-semibold">{nft.name}</h3>
        <p className="mt-0.5 truncate text-sm text-muted">
          {nft.collectionName}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-sm font-medium">
            {nft.price != null ? formatEth(nft.price) : "Not listed"}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 21s-7.5-4.9-10-9.3C.3 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.6h4c.9-1.5 2.3-2.6 4.3-2.6 3.4 0 5.4 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" />
            </svg>
            {formatCompact(nft.likes)}
          </span>
        </div>
      </div>
    </Link>
  );
}
