import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying ArtNFT3D with account:", deployer.address);

  const mintPrice = ethers.parseEther("0.01"); // 0.01 POL per mint
  const royaltyNumerator = 500n; // 500 / 10000 = 5%
  // Point this at your collection metadata once uploaded to IPFS (Pinata).
  const contractURI =
    process.env.CONTRACT_URI ?? "ipfs://REPLACE_WITH_COLLECTION_METADATA_CID/";

  const ArtNFT3D = await ethers.getContractFactory("ArtNFT3D");
  const art = await ArtNFT3D.deploy(mintPrice, royaltyNumerator, contractURI);
  await art.waitForDeployment();

  const address = await art.getAddress();
  console.log("\nArtNFT3D deployed to:", address);
  console.log("\nNext steps:");
  console.log("  1. Copy the address into src/lib/config.ts → MARKETPLACE_CONTRACT_ADDRESS");
  console.log("  2. Set DEMO_MODE = false in src/lib/config.ts");
  console.log("  3. Verify the contract:");
  console.log(`     npx hardhat verify --network amoy ${address} ${mintPrice} ${royaltyNumerator} "${contractURI}"`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
