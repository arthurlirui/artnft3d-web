import Link from "next/link";
import { formatCompact, formatEth } from "@/lib/format";
import type { Collection } from "@/lib/types";

export function CollectionCard({ collection }: { collection: Collection }) {
  const [p, s, a] = collection.palette;

  return (
    <Link
      href={`/explore?collection=${collection.id}`}
      className="card-hover group block overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <div
        className="relative h-32 overflow-hidden"
        style={{
          background: `linear-gradient(120deg, ${p}, ${s} 55%, ${a})`,
        }}
      >
        <div className="absolute inset-0 opacity-40 mix-blend-overlay"
          style={{
            backgroundImage:
              "radial-gradient(circle at 25% 40%, rgba(255,255,255,.55) 0 2px, transparent 3px), radial-gradient(circle at 70% 65%, rgba(255,255,255,.4) 0 2px, transparent 3px)",
          }}
        />
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="truncate font-semibold">{collection.name}</h3>
          {collection.creator.verified && (
            <span className="grid h-4 w-4 place-items-center rounded-full bg-accent-3 text-[9px] font-black text-black">
              ✓
            </span>
          )}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
          {collection.description}
        </p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">Floor</p>
            <p className="font-mono font-medium">{formatEth(collection.floorPrice)}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wide text-muted">Volume</p>
            <p className="font-mono font-medium">{formatCompact(collection.volumeTraded)} ETH</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
