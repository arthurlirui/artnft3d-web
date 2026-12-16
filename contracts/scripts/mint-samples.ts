import { ethers } from "hardhat";

/**
 * Mint sample 3D artworks with fully on-chain metadata (data: URIs — no
 * IPFS needed) and list some of them for sale. Great for testing the
 * frontend against a local chain:
 *
 *   npm run node
 *   npm run deploy:local
 *   npx hardhat run scripts/mint-samples.ts --network localhost
 */

const SAMPLES: {
  name: string;
  description: string;
  style: object;
  listPriceEth?: string;
}[] = [
  {
    name: "Chromatic Being #101",
    description:
      "The first piece minted on this chain — a trefoil soul tied in magenta light, rendered live from its on-chain style recipe.",
    style: {
      shape: "torusKnot",
      material: "holographic",
      palette: ["#ff3d81", "#7b2ff7", "#00e5ff"],
      speed: 0.55,
      seed: 101,
    },
    listPriceEth: "2.45",
  },
  {
    name: "Void Crystal IX",
    description:
      "A deep-void spire pulled from the silence between blocks. Hold still and watch the light pool inside it.",
    style: {
      shape: "crystal",
      material: "glass",
      palette: ["#4361ee", "#3a0ca3", "#4cc9f0"],
      speed: 0.4,
      seed: 204,
    },
    listPriceEth: "3.2",
  },
  {
    name: "Gilded Rift XI",
    description:
      "The moment a monolith splits and the gold inside is exposed. Vault piece — not for sale.",
    style: {
      shape: "shard",
      material: "metal",
      palette: ["#111111", "#d4af37", "#fff3b0"],
      speed: 0.45,
      seed: 303,
    },
  },
];

function toDataUri(metadata: object): string {
  const json = JSON.stringify(metadata);
  return `data:application/json;base64,${Buffer.from(json).toString("base64")}`;
}

async function main() {
  const [deployer] = await ethers.getSigners();
  const address = process.env.CONTRACT_ADDRESS;
  if (!address) {
    throw new Error(
      "Set CONTRACT_ADDRESS in .env (the address printed by deploy.ts), or pass it inline"
    );
  }

  const art = await ethers.getContractAt("ArtNFT3D", address);
  const mintPrice = await art.mintPrice();
  console.log(`Minting ${SAMPLES.length} samples to ${address}…\n`);

  for (const sample of SAMPLES) {
    const attributes = [
      { trait: "Form", value: String(sample.style.shape) },
      { trait: "Material", value: String(sample.style.material) },
      { trait: "Edition", value: "1/1" },
    ];
    const metadata = {
      name: sample.name,
      description: sample.description,
      style: sample.style,
      attributes,
      creator: { name: deployer.address, address: deployer.address },
    };

    const tokenId = await art.nextTokenId();
    await art.mint(toDataUri(metadata), { value: mintPrice });

    let line = `✓ ${sample.name} → token #${tokenId}`;
    if (sample.listPriceEth) {
      await art.list(tokenId, ethers.parseEther(sample.listPriceEth));
      line += ` (listed @ ${sample.listPriceEth} ETH)`;
    }
    console.log(line);
  }

  console.log("\nDone. Restart/reload the frontend — it will read these from the chain.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
