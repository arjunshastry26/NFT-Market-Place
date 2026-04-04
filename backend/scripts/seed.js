require('dotenv').config();
const mongoose = require('mongoose');

const NFT = require('../models/NFT');
const UserTrust = require('../models/UserTrust');
const seedNfts = require('../data/seedNfts.json');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nft_market';

function normalizeWallet(value) {
  return String(value || '').toLowerCase();
}


async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log(`[seed] connected to ${MONGO_URI}`);

  const normalized = seedNfts.map((nft) => ({
    ...nft,
    creator: normalizeWallet(nft.creator),
    owner: normalizeWallet(nft.owner),
    duplicateOf: nft.duplicateOf || [],
    createdAt: new Date(),
    updatedAt: new Date()
  }));

  const tokenIds = normalized.map((n) => n.tokenId);
  await NFT.deleteMany({ tokenId: { $in: tokenIds } });
  await NFT.insertMany(normalized);

  const trustDelta = new Map();
  for (const nft of normalized) {
    const creatorDelta = nft.duplicateFlag ? -20 : 5;
    trustDelta.set(nft.creator, (trustDelta.get(nft.creator) || 0) + creatorDelta);
  }

  for (const [wallet, delta] of trustDelta.entries()) {
    const baseScore = 50 + delta;
    await UserTrust.findOneAndUpdate(
      { wallet },
      { wallet, trustScore: baseScore },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  console.log(`[seed] inserted ${normalized.length} NFTs`);
  console.log('[seed] done');
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('[seed] failed', error);
  await mongoose.disconnect();
  process.exit(1);
});
