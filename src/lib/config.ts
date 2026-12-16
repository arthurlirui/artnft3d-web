import { hardhat, polygon, polygonAmoy } from "viem/chains";

/**
 * Environment-driven configuration. All NEXT_PUBLIC_* vars are safe to
 * expose to the browser; everything else stays server-side.
 *
 *   NEXT_PUBLIC_DEMO_MODE=false        # switch to on-chain data
 *   NEXT_PUBLIC_CONTRACT_ADDRESS=0x…   # required for live mode
 *   NEXT_PUBLIC_CHAIN_ID=31337         # 31337 (local), 80002 (Amoy), 137 (Polygon)
 *   RPC_URL=http://127.0.0.1:8545      # server-side RPC (defaults per chain)
 *   NEXT_PUBLIC_IPFS_GATEWAY=https://ipfs.io/ipfs/
 *   DEPLOY_BLOCK=0                     # scan events from this block
 */

function boolEnv(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v == null) return fallback;
  return v !== "false" && v !== "0";
}

export const SITE_NAME = "ArtNFT3D";
export const SITE_TAGLINE = "Collect sculpted light. Own the third dimension.";

export const DEMO_MODE = boolEnv("NEXT_PUBLIC_DEMO_MODE", true);

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

export const MARKETPLACE_CONTRACT_ADDRESS = (
  process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ?? ZERO_ADDRESS
).toLowerCase();

export const TARGET_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_CHAIN_ID ?? 80002
);

export const IPFS_GATEWAY =
  process.env.NEXT_PUBLIC_IPFS_GATEWAY ?? "https://ipfs.io/ipfs/";

/** Server-side RPC override (falls back to the chain's default). */
export const RPC_URL = process.env.RPC_URL;

/** Block where the contract was deployed — event scans start here. */
export const DEPLOY_BLOCK = Number(process.env.DEPLOY_BLOCK ?? 0);

/** Mint price configured in the contract constructor (0.01 native units). */
export const CONTRACT_MINT_PRICE_ETH = 0.01;

/** Default royalty (basis points, 500 = 5%) configured in the contract. */
export const ROYALTY_BPS = 500;

/** Live mode = demo flag off AND a real contract address configured. */
export function isLiveMode(): boolean {
  return !DEMO_MODE && MARKETPLACE_CONTRACT_ADDRESS !== ZERO_ADDRESS;
}

/** viem chain definition for the configured chain id. */
export function getChain() {
  switch (TARGET_CHAIN_ID) {
    case 31337:
      return hardhat;
    case 137:
      return polygon;
    case 80002:
    default:
      return polygonAmoy;
  }
}

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/explore-chain", label: "Explore Chain" },
  { href: "/gallery", label: "3D Gallery" },
  { href: "/create", label: "Create" },
] as const;
