import { expect } from "chai";
import { ethers } from "hardhat";

const MINT_PRICE = ethers.parseEther("0.01");

async function deploy() {
  const [owner, buyer] = await ethers.getSigners();
  const factory = await ethers.getContractFactory("ArtNFT3D");
  const art = await factory.deploy(MINT_PRICE, 500n, "ipfs://collection/");
  await art.waitForDeployment();
  return { art, owner, buyer };
}

describe("ArtNFT3D", () => {
  it("mints a 1/1 with the supplied token URI", async () => {
    const { art, buyer } = await deploy();

    await art
      .connect(buyer)
      .mint("ipfs://token/0", { value: MINT_PRICE });

    expect(await art.ownerOf(0)).to.equal(buyer.address);
    expect(await art.tokenURI(0)).to.equal("ipfs://token/0");
    expect(await art.nextTokenId()).to.equal(1n);
  });

  it("reverts when the payment is below the mint price", async () => {
    const { art, buyer } = await deploy();

    await expect(
      art.connect(buyer).mint("ipfs://token/0", { value: MINT_PRICE - 1n })
    ).to.be.revertedWithCustomError(art, "InsufficientValue");
  });

  it("refunds overpayment", async () => {
    const { art, buyer } = await deploy();
    const overpay = MINT_PRICE + ethers.parseEther("0.5");

    await expect(
      art.connect(buyer).mint("ipfs://token/0", { value: overpay })
    ).to.changeEtherBalances([buyer, art], [-MINT_PRICE, MINT_PRICE]);
  });

  it("reports ERC-2981 royalties to the deployer", async () => {
    const { art, owner } = await deploy();
    await art.mint("ipfs://token/0", { value: MINT_PRICE });

    const salePrice = ethers.parseEther("1");
    const [receiver, amount] = await art.royaltyInfo(0, salePrice);
    expect(receiver).to.equal(owner.address);
    expect(amount).to.equal(ethers.parseEther("0.05")); // 5%
  });

  it("only lets the owner withdraw proceeds", async () => {
    const { art, buyer } = await deploy();
    await art.connect(buyer).mint("ipfs://token/0", { value: MINT_PRICE });

    await expect(art.connect(buyer).withdraw()).to.be.revertedWithCustomError(
      art,
      "OwnableUnauthorizedAccount"
    );
  });

  it("lists, buys and splits royalties correctly", async () => {
    const { art, owner, buyer } = await deploy();
    await art.mint("ipfs://token/0", { value: MINT_PRICE });

    const price = ethers.parseEther("1");
    await art.list(0, price);
    expect(await art.priceOf(0)).to.equal(price);

    // royalty is 5% → seller gets 0.95, royalty receiver (deployer, also the
    // seller here) gets 0.05; buyer pays exactly 1 ETH total
    await expect(
      art.connect(buyer).buy(0, { value: price })
    ).to.changeEtherBalances([buyer, owner], [-price, price]);

    expect(await art.ownerOf(0)).to.equal(buyer.address);
    expect(await art.priceOf(0)).to.equal(0n); // listing cleared
  });

  it("reverts on buying an unlisted token", async () => {
    const { art, buyer } = await deploy();
    await art.mint("ipfs://token/0", { value: MINT_PRICE });

    await expect(
      art.connect(buyer).buy(0, { value: MINT_PRICE })
    ).to.be.revertedWithCustomError(art, "NotListed");
  });

  it("pays a distinct royalty receiver on sale", async () => {
    const { art, owner, buyer } = await deploy();
    const artist = (await ethers.getSigners())[2];

    await art.mint("ipfs://token/0", { value: MINT_PRICE });
    await art.setDefaultRoyalty(artist.address, 500n); // 5%
    await art.transferFrom(owner.address, buyer.address, 0);
    // buyer lists, owner buys back — artist should receive the royalty
    const price = ethers.parseEther("2");
    await art.connect(buyer).list(0, price);

    await expect(
      art.connect(owner).buy(0, { value: price })
    ).to.changeEtherBalances(
      [owner, buyer, artist],
      [-price, price - ethers.parseEther("0.1"), ethers.parseEther("0.1")]
    );
  });

  it("lets only the owner unlist", async () => {
    const { art, buyer } = await deploy();
    await art.mint("ipfs://token/0", { value: MINT_PRICE });
    await art.list(0, ethers.parseEther("1"));

    await expect(
      art.connect(buyer).unlist(0)
    ).to.be.revertedWithCustomError(art, "NotOwnerOrApproved");

    await art.unlist(0);
    expect(await art.priceOf(0)).to.equal(0n);
  });
});
