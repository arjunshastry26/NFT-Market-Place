const NFTMarketplace = artifacts.require("NFTMarketplace");

contract("NFTMarketplace", (accounts) => {
  const [creator, buyer] = accounts;

  it("mints, lists, and sells NFT", async () => {
    const market = await NFTMarketplace.new({ from: creator });
    const fileHash = web3.utils.keccak256("demo");

    await market.mintNFT("ipfs://token-1", fileHash, false, { from: creator });
    await market.listNFT(0, web3.utils.toWei("1", "ether"), { from: creator });

    await market.buyNFT(0, {
      from: buyer,
      value: web3.utils.toWei("1", "ether"),
    });

    const newOwner = await market.ownerOf(0);
    assert.equal(newOwner, buyer, "buyer should own NFT");
  });

  it("blocks transfer/listing for soulbound NFT", async () => {
    const market = await NFTMarketplace.new({ from: creator });
    const fileHash = web3.utils.keccak256("soulbound");

    await market.mintNFT("ipfs://token-2", fileHash, true, { from: creator });

    try {
      await market.listNFT(0, web3.utils.toWei("1", "ether"), { from: creator });
      assert.fail("Expected revert");
    } catch (error) {
      assert(error.message.includes("Soulbound token cannot be listed"));
    }
  });
});
