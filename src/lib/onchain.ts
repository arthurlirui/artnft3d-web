import "server-only";

import { createPublicClient, formatUnits, http, parseAbiItem } from "viem";
import {
  DEPLOY_BLOCK,
  IPFS_GATEWAY,
  MARKETPLACE_CONTRACT_ADDRESS,
  RPC_URL,
  SITE_NAME,
  ZERO_ADDRESS,
  getChain,
} from "@/lib/config";
import { ART_NFT_3D_ABI } from "@/lib/abi";
import type {
  Activity,
  ArtworkMaterial,
  ArtworkShape,
  ArtworkStyle,
  Collection,
  Creator,
  Nft,
  TokenMetadata,
} from "@/lib/types";
import { seededRandom, truncateAddress } from "@/lib/format";

/**
 * Server-side on-chain data layer. All chain reads happen here (never in
 * the browser): the API routes and server components call these functions,
 * so RPC endpoints, retries and caching stay in one place.
 */

const MAX_TOKENS = 120; // hard cap so a large catalog can't stall a request
const MAX_EVENT_BLOCKS = 40; // max block timestamps fetched for activity
const CACHE_TTL_MS = 15_000; // in-memory TTL protecting the RPC

const client = createPublicClient({
  chain: getChain(),
  transport: http(RPC_URL),
});

const ADDRESS = MARKETPLACE_CONTRACT_ADDRESS as `0x${string}`;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function hueFromAddress(address: string): number {
  let hash = 0;
  for (let i = 2; i < address.length; i++) {
    hash = (hash * 31 + address.charCodeAt(i)) % 360;
  }
  return hash;
}

function addressToCreator(address: string, name?: string): Creator {
  return {
    name: name ?? truncateAddress(address),
    address,
    avatarHue: hueFromAddress(address),
    verified: false,
  };
}

const SHAPES: ArtworkShape[] = [
  "torusKnot",
  "crystal",
  "monolith",
  "helix",
  "orb",
  "shard",
];
const MATERIALS: ArtworkMaterial[] = ["metal", "glass", "holographic", "matte"];
const FALLBACK_PALETTES: [string, string, string][] = [
  ["#ff3d81", "#7b2ff7", "#00e5ff"],
  ["#4361ee", "#3a0ca3", "#4cc9f0"],
  ["#1a1a1a", "#d4af37", "#f5f5f0"],
  ["#06d6a0", "#118ab2", "#ef476f"],
  ["#f72585", "#7209b7", "#3a0ca3"],
  ["#ffba08", "#faa307", "#f48c06"],
];

/** Deterministic style from any string — used when metadata has no recipe. */
function deriveStyle(source: string): ArtworkStyle {
  let seed = 0;
  for (let i = 0; i < source.length; i++) {
    seed = (seed * 31 + source.charCodeAt(i)) % 2147483647;
  }
  const rng = seededRandom(seed || 1);
  const palette =
    FALLBACK_PALETTES[Math.floor(rng() * FALLBACK_PALETTES.length)];
  return {
    shape: SHAPES[Math.floor(rng() * SHAPES.length)],
    material: MATERIALS[Math.floor(rng() * MATERIALS.length)],
    palette,
    speed: 0.3 + rng() * 0.5,
    seed: seed || 1,
  };
}

function normalizeStyle(meta: TokenMetadata, fallbackSource: string): ArtworkStyle {
  const s = meta.style;
  if (
    s &&
    SHAPES.includes(s.shape as ArtworkShape) &&
    MATERIALS.includes(s.material as ArtworkMaterial) &&
    Array.isArray(s.palette) &&
    s.palette.length >= 3
  ) {
    return {
      shape: s.shape as ArtworkShape,
      material: s.material as ArtworkMaterial,
      palette: [s.palette[0], s.palette[1], s.palette[2]],
      speed: typeof s.speed === "number" ? s.speed : 0.5,
      seed: typeof s.seed === "number" ? s.seed : 1,
    };
  }
  return deriveStyle(fallbackSource);
}

/** ipfs://… and data:… and http(s)://… → fetchable URL. */
function resolveUri(uri: string): string {
  if (uri.startsWith("ipfs://")) {
    const cid = uri.replace("ipfs://", "").replace(/^ipfs\//, "");
    return `${IPFS_GATEWAY}${cid}`;
  }
  if (uri.startsWith("/ipfs/")) {
    return `${IPFS_GATEWAY}${uri.replace("/ipfs/", "")}`;
  }
  return uri;
}

async function fetchMetadata(uri: string): Promise<TokenMetadata | null> {
  try {
    const res = await fetch(resolveUri(uri), {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as TokenMetadata;
  } catch {
    return null;
  }
}

/** Run async tasks with bounded concurrency. */
async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker)
  );
  return results;
}

/* ------------------------------------------------------------------ */
/* Token reads                                                         */
/* ------------------------------------------------------------------ */

interface ChainEvents {
  mints: { to: string; tokenId: bigint; at: string }[];
  sales: {
    tokenId: bigint;
    seller: string;
    buyer: string;
    price: bigint;
    at: string;
  }[];
  listings: { tokenId: bigint; seller: string; price: bigint; at: string }[];
}

let eventsCache: { data: ChainEvents; at: number } | null = null;

async function readEvents(force = false): Promise<ChainEvents> {
  if (!force && eventsCache && Date.now() - eventsCache.at < CACHE_TTL_MS) {
    return eventsCache.data;
  }

  const empty: ChainEvents = { mints: [], sales: [], listings: [] };
  try {
    const logs = await client.getLogs({
      address: ADDRESS,
      events: [
        parseAbiItem(
          "event Minted(address indexed to, uint256 indexed tokenId, string tokenURI)"
        ),
        parseAbiItem(
          "event Listed(uint256 indexed tokenId, address indexed seller, uint256 price)"
        ),
        parseAbiItem(
          "event Sold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price)"
        ),
      ],
      fromBlock: BigInt(DEPLOY_BLOCK),
      toBlock: "latest",
    });

    const blockNumbers = [
      ...new Set(logs.map((l) => l.blockNumber).filter((b): b is bigint => b != null)),
    ].slice(0, MAX_EVENT_BLOCKS);
    const blocks = await Promise.all(
      blockNumbers.map((b) => client.getBlock({ blockNumber: b }).catch(() => null))
    );
    const tsByBlock = new Map<bigint, string>();
    blockNumbers.forEach((b, i) => {
      const block = blocks[i];
      if (block) tsByBlock.set(b, new Date(Number(block.timestamp) * 1000).toISOString());
    });
    const tsOf = (b?: bigint) =>
      (b != null ? tsByBlock.get(b) : undefined) ?? new Date(0).toISOString();

    const data: ChainEvents = { mints: [], sales: [], listings: [] };
    for (const log of logs) {
      if (log.eventName === "Minted") {
        const { to, tokenId } = log.args;
        if (!to || tokenId === undefined) continue;
        data.mints.push({ to, tokenId, at: tsOf(log.blockNumber) });
      } else if (log.eventName === "Listed") {
        const { tokenId, seller, price } = log.args;
        if (tokenId === undefined || !seller || price === undefined) continue;
        data.listings.push({
          tokenId,
          seller,
          price,
          at: tsOf(log.blockNumber),
        });
      } else if (log.eventName === "Sold") {
        const { tokenId, seller, buyer, price } = log.args;
        if (tokenId === undefined || !seller || !buyer || price === undefined)
          continue;
        data.sales.push({
          tokenId,
          seller,
          buyer,
          price,
          at: tsOf(log.blockNumber),
        });
      }
    }

    eventsCache = { data, at: Date.now() };
    return data;
  } catch {
    return empty; // event indexers can be unavailable — degrade gracefully
  }
}

/** Single-token read without multicall (for chains lacking Multicall3). */
async function readTokenFields(id: bigint): Promise<
  { id: bigint; uri: string; owner: string; price: bigint } | null
> {
  const [uri, owner, price] = await Promise.all([
    client
      .readContract({
        address: ADDRESS,
        abi: ART_NFT_3D_ABI,
        functionName: "tokenURI",
        args: [id],
      })
      .catch(() => null),
    client
      .readContract({
        address: ADDRESS,
        abi: ART_NFT_3D_ABI,
        functionName: "ownerOf",
        args: [id],
      })
      .catch(() => null),
    client
      .readContract({
        address: ADDRESS,
        abi: ART_NFT_3D_ABI,
        functionName: "priceOf",
        args: [id],
      })
      .catch(() => null),
  ]);
  if (uri === null || owner === null) return null;
  return {
    id,
    uri,
    owner: owner.toLowerCase(),
    price: price ?? 0n,
  };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

let nftsCache: { data: Nft[]; at: number } | null = null;

export async function getOnchainNfts(force = false): Promise<Nft[]> {
  if (!force && nftsCache && Date.now() - nftsCache.at < CACHE_TTL_MS) {
    return nftsCache.data;
  }

  const total = await client.readContract({
    address: ADDRESS,
    abi: ART_NFT_3D_ABI,
    functionName: "nextTokenId",
  });
  const count = Math.min(Number(total), MAX_TOKENS);
  if (count === 0) {
    nftsCache = { data: [], at: Date.now() };
    return [];
  }

  // Read uri/owner/price per token. Real networks (Polygon etc.) have
  // Multicall3 deployed, so we batch 3 reads per token into round-trips.
  // A fresh local hardhat node has no Multicall3 — fall back to parallel
  // individual reads instead.
  const rounds: { id: bigint; uri: string; owner: string; price: bigint }[] = [];
  const chain = getChain();
  const hasMulticall = Boolean(
    (chain.contracts as { multicall3?: unknown } | undefined)?.multicall3
  );

  for (let start = 0; start < count; start += 30) {
    const ids = Array.from(
      { length: Math.min(30, count - start) },
      (_, i) => BigInt(start + i)
    );

    if (hasMulticall) {
      const contracts = ids.flatMap((id) => [
        { address: ADDRESS, abi: ART_NFT_3D_ABI, functionName: "tokenURI" as const, args: [id] as const },
        { address: ADDRESS, abi: ART_NFT_3D_ABI, functionName: "ownerOf" as const, args: [id] as const },
        { address: ADDRESS, abi: ART_NFT_3D_ABI, functionName: "priceOf" as const, args: [id] as const },
      ]);
      const results = await client.multicall({ contracts, allowFailure: true });
      for (let i = 0; i < ids.length; i++) {
        const uri = results[i * 3];
        const owner = results[i * 3 + 1];
        const price = results[i * 3 + 2];
        if (uri.status !== "success" || owner.status !== "success") continue;
        rounds.push({
          id: ids[i],
          uri: uri.result as string,
          owner: (owner.result as string).toLowerCase(),
          price: price.status === "success" ? (price.result as bigint) : 0n,
        });
      }
    } else {
      const batch = await Promise.all(ids.map((id) => readTokenFields(id)));
      rounds.push(...(batch.filter(Boolean) as typeof rounds));
    }
  }

  const events = await readEvents();
  const mintByToken = new Map(events.mints.map((m) => [Number(m.tokenId), m]));

  // fetch metadata with bounded concurrency
  const metadata = await mapLimit(rounds, 8, (r) => fetchMetadata(r.uri));

  const contractName = await client
    .readContract({
      address: ADDRESS,
      abi: ART_NFT_3D_ABI,
      functionName: "name",
    })
    .catch(() => SITE_NAME);

  const nfts: Nft[] = rounds.map((r, i) => {
    const meta = metadata[i];
    const tokenId = Number(r.id);
    const mint = mintByToken.get(tokenId);
    const style = meta
      ? normalizeStyle(meta, r.uri)
      : deriveStyle(r.uri);

    return {
      id: String(tokenId),
      tokenId,
      name: meta?.name ?? `Piece #${tokenId}`,
      description: meta?.description ?? "",
      collectionId: "onchain",
      collectionName: contractName,
      style,
      creator: mint
        ? addressToCreator(mint.to, meta?.creator?.name)
        : meta?.creator
          ? addressToCreator(meta.creator.address ?? ZERO_ADDRESS, meta.creator.name)
          : { name: "Unknown", address: ZERO_ADDRESS, avatarHue: 260, verified: false },
      owner: addressToCreator(r.owner),
      price: r.price > 0n ? Number(formatUnits(r.price, 18)) : null,
      likes: 0, // social signals are off-chain by design
      views: 0,
      createdAt: mint?.at ?? new Date(0).toISOString(),
      attributes:
        meta?.attributes && meta.attributes.length > 0
          ? meta.attributes
          : [
              { trait: "Form", value: style.shape },
              { trait: "Material", value: style.material },
              { trait: "Edition", value: "1/1" },
            ],
    };
  });

  nftsCache = { data: nfts, at: Date.now() };
  return nfts;
}

export async function getOnchainNftById(id: string): Promise<Nft | undefined> {
  const all = await getOnchainNfts();
  return all.find((n) => n.id === id);
}

export async function getOnchainCollections(): Promise<Collection[]> {
  const nfts = await getOnchainNfts();
  if (nfts.length === 0) return [];
  const events = await readEvents();

  const listed = nfts.filter((n) => n.price != null).map((n) => n.price!);
  const volume = events.sales.reduce((acc, s) => acc + Number(formatUnits(s.price, 18)), 0);

  return [
    {
      id: "onchain",
      name: nfts[0].collectionName,
      description:
        "Every piece minted through the ArtNFT3D contract, read live from the chain. Prices, owners and provenance are exactly what the contract says.",
      palette: ["#8b5cf6", "#d946ef", "#22d3ee"],
      creator: { name: SITE_NAME, address: ADDRESS, avatarHue: 268, verified: true },
      floorPrice: listed.length > 0 ? Math.min(...listed) : 0,
      volumeTraded: volume,
      itemCount: nfts.length,
    },
  ];
}

export async function getOnchainActivity(limit = 12): Promise<Activity[]> {
  const [nfts, events] = await Promise.all([getOnchainNfts(), readEvents()]);
  const nameOf = new Map(nfts.map((n) => [n.id, n.name]));

  const items: Activity[] = [];
  for (const m of events.mints) {
    items.push({
      id: `mint-${m.tokenId}`,
      type: "minted",
      nftId: String(m.tokenId),
      nftName: nameOf.get(String(m.tokenId)) ?? `#${m.tokenId}`,
      actor: truncateAddress(m.to),
      at: m.at,
    });
  }
  for (const l of events.listings) {
    items.push({
      id: `list-${l.tokenId}-${l.price}`,
      type: "listed",
      nftId: String(l.tokenId),
      nftName: nameOf.get(String(l.tokenId)) ?? `#${l.tokenId}`,
      actor: truncateAddress(l.seller),
      amount: Number(formatUnits(l.price, 18)),
      at: l.at,
    });
  }
  for (const s of events.sales) {
    items.push({
      id: `sale-${s.tokenId}-${s.at}`,
      type: "sale",
      nftId: String(s.tokenId),
      nftName: nameOf.get(String(s.tokenId)) ?? `#${s.tokenId}`,
      actor: truncateAddress(s.buyer),
      amount: Number(formatUnits(s.price, 18)),
      at: s.at,
    });
  }

  return items
    .sort((a, b) => +new Date(b.at) - +new Date(a.at))
    .slice(0, limit);
}

export async function getOnchainOwnedBy(address: string): Promise<Nft[]> {
  const all = await getOnchainNfts();
  const lower = address.toLowerCase();
  return all.filter((n) => n.owner.address.toLowerCase() === lower);
}

export async function getOnchainStats() {
  const [nfts, events] = await Promise.all([getOnchainNfts(), readEvents()]);
  return {
    totalVolume: events.sales.reduce(
      (acc, s) => acc + Number(formatUnits(s.price, 18)),
      0
    ),
    artworks: nfts.length,
    artists: new Set(events.mints.map((m) => m.to)).size,
    collectors: new Set(nfts.map((n) => n.owner.address)).size,
  };
}

/** Bust the in-memory caches (used after a confirmed transaction). */
export function invalidateOnchainCache() {
  nftsCache = null;
  eventsCache = null;
}
