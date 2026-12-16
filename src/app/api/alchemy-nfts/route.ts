import { NextRequest, NextResponse } from "next/server";
import { Network, Alchemy, NftFilters } from "alchemy-sdk";

/**
 * POST /api/alchemy-nfts
 *
 * Fetches real on-chain NFTs via the Alchemy SDK. Supports two modes:
 *   - fetchMethod "wallet" | "connectedWallet" → getNftsForOwner
 *   - fetchMethod "collection"                → getNftsForContract
 *
 * Body: { address, fetchMethod, chain, pageKey?, excludeFilter? }
 * Returns: { nfts: AlchemyNft[], pageKey?: string }
 */

export interface AlchemyNft {
  contract: string;
  symbol: string;
  collectionName: string | null;
  media: string;
  verified: string | undefined;
  tokenType: string;
  tokenId: string;
  title: string;
  description: string;
  format: string;
}

const CHAIN_MAP: Record<string, Network> = {
  ETH_MAINNET: Network.ETH_MAINNET,
  MATIC_MAINNET: Network.MATIC_MAINNET,
  ETH_SEPOLIA: Network.ETH_SEPOLIA,
  MATIC_AMOY: Network.MATIC_AMOY,
};

export async function POST(req: NextRequest) {
  const apiKey = process.env.ALCHEMY_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ALCHEMY_API_KEY is not configured. Set it in .env.local" },
      { status: 500 }
    );
  }

  try {
    const {
      address,
      fetchMethod,
      chain,
      pageKey,
      excludeFilter,
    } = await req.json();

    const network = CHAIN_MAP[chain] ?? Network.ETH_MAINNET;
    const alchemy = new Alchemy({ apiKey, network });

    const isOwnerFetch =
      fetchMethod === "wallet" || fetchMethod === "connectedWallet";

    let rawNfts: any[];
    let nextPageKey: string | undefined;

    if (isOwnerFetch) {
      const result = await alchemy.nft.getNftsForOwner(address, {
        pageSize: 100,
        excludeFilters: excludeFilter ? [NftFilters.SPAM] : undefined,
        pageKey: pageKey || undefined,
      });
      rawNfts = result.ownedNfts;
      nextPageKey = result.pageKey;
    } else {
      const result = await alchemy.nft.getNftsForContract(address, {
        pageKey: pageKey || undefined,
        pageSize: 100,
      });
      rawNfts = result.nfts;
      nextPageKey = result.pageKey;
    }

    const formatted: AlchemyNft[] = rawNfts.map((nft) => ({
      contract: nft.contract?.address ?? "",
      symbol: nft.contract?.symbol ?? "",
      collectionName: nft.contract?.openSea?.collectionName ?? null,
      media:
        nft.media?.[0]?.gateway ??
        "https://via.placeholder.com/500",
      verified: nft.contract?.openSea?.safelistRequestStatus,
      tokenType: nft.tokenType ?? "UNKNOWN",
      tokenId: String(nft.tokenId ?? ""),
      title: nft.title ?? "",
      description: nft.description ?? "",
      format: nft.media?.[0]?.format ?? "png",
    }));

    // Filter out items with no title/description/media (same as old project)
    const filtered = formatted.filter(
      (nft) => nft.title.length > 0 && nft.description.length > 0 && nft.media
    );

    return NextResponse.json({
      nfts: filtered.length > 0 ? filtered : null,
      pageKey: nextPageKey ?? null,
    });
  } catch (e) {
    console.error("[api/alchemy-nfts]", e);
    return NextResponse.json(
      { error: "Failed to fetch NFTs from Alchemy. Check your API key and address." },
      { status: 500 }
    );
  }
}
