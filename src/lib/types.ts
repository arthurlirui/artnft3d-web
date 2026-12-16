export type ArtworkShape =
  | "torusKnot"
  | "crystal"
  | "monolith"
  | "helix"
  | "orb"
  | "shard";

export type ArtworkMaterial = "metal" | "glass" | "holographic" | "matte";

/** Procedural visual recipe — every NFT is rendered from this. */
export interface ArtworkStyle {
  shape: ArtworkShape;
  material: ArtworkMaterial;
  /** [primary, secondary, accent] hex colors */
  palette: [string, string, string];
  /** idle rotation speed multiplier */
  speed: number;
  /** deterministic variation seed */
  seed: number;
}

export interface Creator {
  name: string;
  address: string;
  avatarHue: number;
  verified: boolean;
}

export interface NftAttribute {
  trait: string;
  value: string;
}

export interface Nft {
  id: string;
  tokenId: number;
  name: string;
  description: string;
  collectionId: string;
  /** denormalized for cheap rendering in cards */
  collectionName: string;
  style: ArtworkStyle;
  creator: Creator;
  owner: Creator;
  /** listing price in ETH; null = not for sale */
  price: number | null;
  likes: number;
  views: number;
  createdAt: string;
  attributes: NftAttribute[];
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  palette: [string, string, string];
  creator: Creator;
  floorPrice: number;
  volumeTraded: number;
  itemCount: number;
}

export type ActivityType =
  | "minted"
  | "sale"
  | "listed"
  | "offer"
  | "transfer";

export interface Activity {
  id: string;
  type: ActivityType;
  nftId: string;
  nftName: string;
  actor: string;
  amount?: number;
  at: string;
}

/** Token metadata JSON shape (IPFS or on-chain data: URI). */
export interface TokenMetadata {
  name?: string;
  description?: string;
  image?: string;
  style?: {
    shape?: string;
    material?: string;
    palette?: string[];
    speed?: number;
    seed?: number;
  };
  attributes?: NftAttribute[];
  creator?: { name?: string; address?: string };
}
