const mongoose = require("mongoose");

const nftSchema = new mongoose.Schema(
  {
    tokenId: { type: Number, index: true },
    title: String,
    description: String,
    creator: { type: String, index: true },
    owner: { type: String, index: true },
    priceEth: Number,
    tokenURI: String,
    filePath: String,
    fileHash: { type: String, index: true },
    pHash: { type: String, index: true },
    duplicateFlag: { type: Boolean, default: false },
    duplicateOf: [Number],
    isSoulbound: { type: Boolean, default: false },
    listed: { type: Boolean, default: true },
    popularity: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("NFT", nftSchema);
