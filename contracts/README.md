# ArtNFT3D Contracts

ERC-721 contract behind the ArtNFT3D marketplace: 1/1 3D artworks, IPFS or
on-chain data: metadata (the procedural "style recipe"), ERC-2981 creator
royalties, and a **built-in fixed-price marketplace** (`list` / `unlist` /
`buy` — the sale settles inside the token contract, so no separate
marketplace approval is needed and royalties are paid on every sale).

## Quick start

```bash
cd contracts
npm install
npm run compile
npm test
```

## Local deployment + sample art (best for trying the frontend)

```bash
# terminal 1 — local chain
npm run node

# terminal 2 — deploy, then mint 3 sample pieces (2 of them listed)
npm run deploy:local
CONTRACT_ADDRESS=<printed address> npx hardhat run scripts/mint-samples.ts --network localhost
```

Then point the frontend at it (see the root README's "live mode" section).

## Deploy to Polygon Amoy testnet

1. Create `.env` (git-ignored):

   ```
   PRIVATE_KEY=0x<your-test-wallet-private-key>
   # optional, defaults to the public Amoy RPC
   AMOY_RPC_URL=https://rpc-amoy.polygon.technology
   ```

2. Get test POL from the [Amoy faucet](https://faucet.polygon.technology/).

3. Deploy:

   ```bash
   npm run deploy:amoy
   ```

4. Copy the printed address into `src/lib/config.ts`
   (`MARKETPLACE_CONTRACT_ADDRESS`) and set `DEMO_MODE = false` — the
   frontend switches from mock data to on-chain data.

## Going to mainnet

Same flow with `npm run deploy:polygon` and a funded mainnet deployer. Get
amoy/mainnet RPC URLs from Alchemy or Infura and set `POLYGON_RPC_URL`.

## Token metadata format

`mint(tokenURI)` expects an IPFS URI to JSON like:

```json
{
  "name": "Chromatic Being #001",
  "description": "A trefoil soul tied in magenta light…",
  "animation_url": "ipfs://<renderer-bundle>/",
  "style": {
    "shape": "torusKnot",
    "material": "metal",
    "palette": ["#ff3d81", "#7b2ff7", "#00e5ff"],
    "speed": 0.55,
    "seed": 101
  }
}
```

The `style` object is the same recipe `ArtworkScene` consumes, so any
client (including this marketplace) can reproduce the exact piece forever.
