# ArtNFT3D

A curated **3D NFT marketplace** with a walkable virtual gallery. Every
artwork is a live, procedural 3D render — not a static image — minted as a
1/1 ERC-721 with built-in creator royalties and **a real on-chain data
layer**: the site can read tokens, prices, owners and provenance directly
from the ArtNFT3D contract.

![stack](https://img.shields.io/badge/Next.js%2016-React%2019-black) ![three](https://img.shields.io/badge/Three.js-R3F_9-white) ![chain](https://img.shields.io/badge/Polygon-Amoy-purple)

## ✨ What's inside

| Area | Details |
|---|---|
| **Landing** | Real-time WebGL hero (iridescent torus knot, reflective floor), featured drops, trending collections |
| **Explore** | Search, collection chips, sort, "for sale" filter |
| **Asset detail** | Interactive orbit viewer, buy flow, attributes, provenance, chain details |
| **3D Gallery** | A first-person walkable room — 8 lit frames, click any piece to open it |
| **Create** | Sculpt a piece (form / material / palette) with **live 3D preview**, then mint it — with fully on-chain metadata (the style recipe is base64-encoded into the token URI, no IPFS needed) |
| **Account** | Wallet profile, on-chain holdings, activity feed |
| **On-chain data layer** | `src/lib/onchain.ts` — viem public client, batched multicall reads (with a no-Multicall3 fallback for local chains), IPFS/data-URI metadata resolution, `Minted/Listed/Sold` event indexing for activity, provenance and stats |
| **Contract** | `contracts/` — ERC-721 + ERC-2981 royalties + built-in fixed-price marketplace (`list`/`buy` with royalty split), Hardhat tests & deploy scripts |

## 🧱 Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4** (dark glassmorphism design system in `globals.css`)
- **Three.js** via **@react-three/fiber 9** + **drei 10** — all art is
  generated procedurally from a `style` recipe; no external 3D assets or
  HDR fetches, so it works fully offline
- **wagmi 3 + viem 2** — MetaMask / injected wallet connection
- **Solidity + OpenZeppelin 5 + Hardhat** (in `contracts/`)

## 🚀 Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The site runs fully in
**demo mode** out of the box — connect MetaMask (any network, even without
funds) and the whole flow works: browse → orbit art → walk the gallery →
mint → "buy". No transactions are broadcast.

## 🎭 Demo mode ⇄ live mode

All marketplace reads go through **`src/lib/marketplace.ts`**, which is a
dispatcher: demo mode resolves against `src/lib/mock-data.ts`; live mode
calls **`src/lib/onchain.ts`**, which reads the ArtNFT3D contract via viem.
Client pages fetch through the API routes (`/api/nfts`, `/api/collections`,
`/api/activity`) with React Query, so the RPC stays server-side.

The mode is controlled entirely by environment variables (see
`.env.example`):

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_DEMO_MODE` | `true` (default) = mock data; `false` = on-chain |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | deployed ArtNFT3D address (required for live) |
| `NEXT_PUBLIC_CHAIN_ID` | `31337` local, `80002` Amoy, `137` Polygon |
| `RPC_URL` | server-side RPC override (e.g. an Alchemy endpoint) |
| `DEPLOY_BLOCK` | block of deployment — event scans start here |

### Try live mode against a local chain (2 minutes)

```bash
# 1. local chain + contract
cd contracts && npm install
npm run node                      # terminal 1
npm run deploy:local              # terminal 2 → prints the address
CONTRACT_ADDRESS=0x… npx hardhat run scripts/mint-samples.ts --network localhost

# 2. point the frontend at it (.env.local)
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_CONTRACT_ADDRESS=0x…  # from deploy output
NEXT_PUBLIC_CHAIN_ID=31337
RPC_URL=http://127.0.0.1:8545

# 3. rebuild & run
npm run build && npm start
```

The site now shows **real chain data**: names/styles from on-chain metadata,
prices from `priceOf`, owners from `ownerOf`, and activity/provenance/stats
from `Minted/Listed/Sold` events. Buy a listed piece from another hardhat
account and the site reflects the new owner, cleared listing and `Sold`
event within the 15s read cache.

### Deploying to a real network

```bash
cd contracts
npm run deploy:amoy      # testnet (needs PRIVATE_KEY + faucet POL)
npm run deploy:polygon   # mainnet
```

Then set the env vars above (chain id 80002 / 137), ideally with an
Alchemy/Infura `RPC_URL`. In live mode the **Buy** and **Mint** buttons
execute real `writeContract` transactions — mint metadata (including the
style recipe) is base64-encoded on-chain, so no IPFS is required.

See [`contracts/README.md`](contracts/README.md) for the token metadata
format (the same `style` object the renderer consumes travels with each
token, so pieces render identically forever).

## 📁 Project structure

```
src/
  app/
    page.tsx            # home (server, awaits the data layer)
    asset/[id]/         # detail (server, request-time in live mode)
    explore|gallery|account|create   # client pages (React Query → /api)
    api/                # nfts / collections / activity / refresh routes
  components/
    three/              # WebGL scenes: artwork, hero, walkable gallery
    artwork-poster.tsx  # cheap 2D SVG posters for card grids
    buy-panel.tsx       # simulated buy (demo) or writeContract buy (live)
    ...
  lib/
    types.ts            # Nft / Collection / ArtworkStyle models
    mock-data.ts        # demo catalog (4 collections, 12 pieces)
    marketplace.ts      # demo ⇄ on-chain dispatcher (server-only)
    onchain.ts          # viem reads: multicall, IPFS/data-URI, events
    config.ts           # env-driven mode/chain/contract config
    abi.ts              # typed contract ABI (parseAbi)
    sort.ts | format.ts | fetchers.ts
contracts/              # standalone Hardhat project
```

## 📜 Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `cd contracts && npm test` | Contract test suite |
