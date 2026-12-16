import { ethers } from "hardhat";
async function main() {
  const [, buyer] = await ethers.getSigners();
  const art = await ethers.getContractAt("ArtNFT3D", "0x5FbDB2315678afecb367f032d93F642f64180aa3");
  const price = await art.priceOf(1);
  await (await art.connect(buyer).buy(1, { value: price })).wait();
  console.log("buyer:", buyer.address, "now owns token 1:", await art.ownerOf(1), "| priceOf(1):", await art.priceOf(1));
}
main().catch((e) => { console.error(e); process.exit(1); });
