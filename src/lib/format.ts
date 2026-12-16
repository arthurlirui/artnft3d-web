export function truncateAddress(address?: string | null, size = 4): string {
  if (!address) return "";
  if (address.length <= size * 2 + 2) return address;
  return `${address.slice(0, size + 2)}…${address.slice(-size)}`;
}

export function formatEth(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value.toLocaleString("en-US", {
    maximumFractionDigits: 3,
  })} ETH`;
}

export function formatCompact(n: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function timeAgo(iso: string): string {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [
    [60, "s"],
    [3600, "m"],
    [86400, "h"],
    [2592000, "d"],
    [31536000, "mo"],
  ];
  if (seconds < 60) return `${seconds}s ago`;
  for (let i = 1; i < units.length; i++) {
    const [limit, unit] = units[i];
    if (seconds < limit) {
      return `${Math.floor(seconds / units[i - 1][0])}${unit} ago`;
    }
  }
  return `${Math.floor(seconds / 31536000)}y ago`;
}

/** Deterministic pseudo-random in [0,1) from a seed — keeps procedural art stable. */
export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
