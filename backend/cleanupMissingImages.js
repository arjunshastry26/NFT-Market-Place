require("dotenv").config();
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const NFT = require("./models/NFT");

const uploadsDir = path.join(__dirname, "uploads");

async function cleanupMissingImages() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/nft_market");
    console.log("✅ MongoDB connected");

    // Get all NFTs
    const allNFTs = await NFT.find({});
    console.log(`\n📊 Total NFTs in database: ${allNFTs.length}`);

    // Find NFTs with missing images
    const missingImages = [];
    const validNFTs = [];

    for (const nft of allNFTs) {
      if (nft.filePath) {
        const fullPath = path.join(uploadsDir, nft.filePath);
        if (!fs.existsSync(fullPath)) {
          missingImages.push({
            tokenId: nft.tokenId,
            title: nft.title,
            filePath: nft.filePath,
            creator: nft.creator
          });
          console.log(`❌ Missing: NFT #${nft.tokenId} "${nft.title}" (path: ${nft.filePath})`);
        } else {
          validNFTs.push(nft.tokenId);
        }
      } else {
        missingImages.push({
          tokenId: nft.tokenId,
          title: nft.title,
          filePath: "NO_PATH",
          creator: nft.creator
        });
        console.log(`❌ Missing Path: NFT #${nft.tokenId} "${nft.title}"`);
      }
    }

    console.log(`\n📋 Summary:`);
    console.log(`   Valid images: ${validNFTs.length}`);
    console.log(`   Missing images: ${missingImages.length}`);

    if (missingImages.length > 0) {
      console.log(`\n⚠️  NFTs with missing images:`);
      missingImages.forEach((nft) => {
        console.log(`   - #${nft.tokenId}: ${nft.title} (${nft.filePath})`);
      });

      // Delete NFTs with missing images
      console.log(`\n🗑️  Deleting ${missingImages.length} NFTs with missing images...`);
      const tokenIdsToDelete = missingImages.map((nft) => nft.tokenId);
      const deleteResult = await NFT.deleteMany({ tokenId: { $in: tokenIdsToDelete } });
      console.log(`✅ Deleted ${deleteResult.deletedCount} NFTs`);
    } else {
      console.log(`\n✨ All NFTs have valid images! No cleanup needed.`);
    }

    console.log(`\n✅ Cleanup complete`);
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
    process.exit(0);
  }
}

cleanupMissingImages();
