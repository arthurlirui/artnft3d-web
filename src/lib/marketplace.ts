import { isLiveMode } from "./config";
import { activities, collections, nfts } from "./mock-data";
import type { Activity, Collection, Nft } from "./types";
import * as onchain from "./onchain";

/**
 * Marketplace data-access layer — the single switch between demo data and
 * real on-chain data.
 *
 * - DEMO_MODE (default): everything resolves against src/lib/mock-data.ts.
 * - Live mode (NEXT_PUBLIC_DEMO_MODE=false + contract address set): every
 *   read goes to the ArtNFT3D ERC-721 contract via src/lib/onchain.ts.
 *
 * This module is server-side only (onchain.ts pulls in "server-only").
 * Client components read through the /api/* routes instead.
 */

/* ------------------------------------------------------------------ */
/* Mock implementations                                                */
/* ------------------------------------------------------------------ */

function withCollectionName(n: Omit<Nft, "collectionName">): Nft {
  const collection = collections.find((c) => c.id === n.collectionId);
  return { ...n, collectionName: collection?.name ?? "Unknown" };
}

const mockNfts = (): Nft[] => nfts.map(withCollectionName);

function mockGetNftById(id: string): Nft | undefined {
  return mockNfts().find((n) => n.id === id);
}

function mockFeatured(count: number): Nft[] {
  return [...nfts]
    .sort((a, b) => b.likes - a.likes)
    .slice(0, count)
    .map(withCollectionName);
}

function mockRelated(nft: Nft, count: number): Nft[] {
  const all = mockNfts();
  return all
    .filter((n) => n.id !== nft.id && n.collectionId === nft.collectionId)
    .concat(all.filter((n) => n.id !== nft.id && n.collectionId !== nft.collectionId))
    .slice(0, count);
}

function mockOwnedBy(address: string): Nft[] {
  if (!address) return [];
  const hash = [...address].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const start = hash % Math.max(1, nfts.length - 3);
  return nfts.slice(start, start + 3).map(withCollectionName);
}

/* ------------------------------------------------------------------ */
/* Public async API                                                    */
/* ------------------------------------------------------------------ */

export async function getNfts(): Promise<Nft[]> {
  return isLiveMode() ? onchain.getOnchainNfts() : mockNfts();
}

export async function getListedNfts(): Promise<Nft[]> {
  return (await getNfts()).filter((n) => n.price != null);
}

export async function getNftById(id: string): Promise<Nft | undefined> {
  return isLiveMode()
    ? onchain.getOnchainNftById(id)
    : mockGetNftById(id);
}

export async function getFeaturedNfts(count = 6): Promise<Nft[]> {
  if (isLiveMode()) {
    return (await onchain.getOnchainNfts()).slice(0, count);
  }
  return mockFeatured(count);
}

export async function getRelatedNfts(nft: Nft, count = 4): Promise<Nft[]> {
  if (isLiveMode()) {
    return (await onchain.getOnchainNfts())
      .filter((n) => n.id !== nft.id)
      .slice(0, count);
  }
  return mockRelated(nft, count);
}

export async function getCollections(): Promise<Collection[]> {
  if (isLiveMode()) return onchain.getOnchainCollections();
  return collections;
}

export async function getTrendingCollections(): Promise<Collection[]> {
  if (isLiveMode()) return onchain.getOnchainCollections();
  return [...collections].sort((a, b) => b.volumeTraded - a.volumeTraded);
}

export async function getNftsByCollection(collectionId: string): Promise<Nft[]> {
  return (await getNfts()).filter((n) => n.collectionId === collectionId);
}

export async function getActivity(limit = 8): Promise<Activity[]> {
  if (isLiveMode()) return onchain.getOnchainActivity(limit);
  return activities.slice(0, limit);
}

/**
 * NFTs owned by an address. Demo mode samples from the catalog; live mode
 * filters real on-chain owners.
 */
export async function getNftsOwnedBy(address: string): Promise<Nft[]> {
  if (isLiveMode()) return onchain.getOnchainOwnedBy(address);
  return mockOwnedBy(address);
}

export async function getMarketStats() {
  if (isLiveMode()) return onchain.getOnchainStats();
  const totalVolume = collections.reduce((acc, c) => acc + c.volumeTraded, 0);
  return {
    totalVolume,
    artworks: nfts.length * 137, // the demo catalog pretends to be bigger
    artists: 4,
    collectors: 2841,
  };
}

/** Bust chain-read caches after a confirmed transaction (live mode). */
export function invalidateCaches() {
  if (isLiveMode()) onchain.invalidateOnchainCache();
}
