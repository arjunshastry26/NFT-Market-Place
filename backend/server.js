require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const sharpPhash = require("sharp-phash");
const { Web3 } = require("web3");

const NFT = require("./models/NFT");
const UserTrust = require("./models/UserTrust");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/metadata", express.static(path.join(__dirname, "metadata")));

const uploadsDir = path.join(__dirname, "uploads");
const metadataDir = path.join(__dirname, "metadata");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(metadataDir)) fs.mkdirSync(metadataDir, { recursive: true });

const upload = multer({ dest: uploadsDir });
const PHASH_THRESHOLD = 10;

const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:7545";
const web3 = new Web3(new Web3.providers.HttpProvider(RPC_URL));

const PRIVATE_KEY = process.env.PRIVATE_KEY;
let backendSigner = null;
if (PRIVATE_KEY) {
  backendSigner = web3.eth.accounts.privateKeyToAccount(PRIVATE_KEY);
  web3.eth.accounts.wallet.add(backendSigner);
  web3.eth.defaultAccount = backendSigner.address;
}

let contractABI = [];
const envABI = process.env.CONTRACT_ABI;
if (envABI && envABI.trim() !== "[]") {
  try {
    contractABI = JSON.parse(envABI);
  } catch (error) {
    console.warn("Invalid CONTRACT_ABI in .env, falling back to build artifact");
  }
}
if (contractABI.length === 0) {
  const contractArtifact = require("../build/contracts/NFTMarketplace.json");
  contractABI = contractArtifact.abi;
}

const contractAddress = process.env.CONTRACT_ADDRESS || "";
const contract = contractAddress ? new web3.eth.Contract(contractABI, contractAddress) : null;

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/nft_market")
  .then(() => console.log("MongoDB connected"))
  .catch((e) => console.error("MongoDB connection failed", e.message));

function hammingDistance(hexA, hexB) {
  const a = BigInt(`0x${hexA}`);
  const b = BigInt(`0x${hexB}`);
  let xor = a ^ b;
  let count = 0;
  while (xor > 0n) {
    count += Number(xor & 1n);
    xor >>= 1n;
  }
  return count;
}

async function getOrCreateUser(wallet) {
  const normalized = wallet.toLowerCase();
  let user = await UserTrust.findOne({ wallet: normalized });
  if (!user) {
    user = await UserTrust.create({ wallet: normalized, trustScore: 50 });
  }
  return user;
}

function trustLabel(score) {
  if (score >= 80) return "High Trust";
  if (score >= 50) return "Medium Trust";
  return "Low Trust";
}

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file provided" });

    const fileBuffer = fs.readFileSync(req.file.path);
    const sha256 = crypto.createHash("sha256").update(fileBuffer).digest("hex");
    const pHash = await sharpPhash(req.file.path);

    const existing = await NFT.find({ pHash: { $exists: true, $ne: null } });
    const similar = existing
      .map((item) => ({ tokenId: item.tokenId, distance: hammingDistance(pHash, item.pHash) }))
      .filter((x) => x.distance < PHASH_THRESHOLD);

    const duplicateFlag = similar.length > 0;

    return res.json({
      filePath: `/uploads/${path.basename(req.file.path)}`,
      fileHash: sha256,
      pHash,
      duplicateFlag,
      similar,
      threshold: PHASH_THRESHOLD,
      explanation:
        "pHash turns an image into a compact perceptual signature. Hamming distance < 10 indicates strong visual similarity in this demo."
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.post("/mint", async (req, res) => {
  try {
    const { title, description, creator, tokenURI, fileHash, pHash, duplicateFlag, isSoulbound, priceEth, tokenId: requestTokenId, transactionHash, listed: requestListed } = req.body;
    if (!creator || !tokenURI || !fileHash) {
      return res.status(400).json({ error: "creator, tokenURI, fileHash are required" });
    }

    const metadata = {
      title,
      description,
      creator,
      timestamp: new Date().toISOString(),
      fileHash,
      transactionHash
    };

    const metadataFile = `${Date.now()}-${Math.random().toString(36).slice(2)}.json`;
    const metadataPath = path.join(__dirname, "metadata", metadataFile);
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

    let tokenId = requestTokenId !== undefined ? Number(requestTokenId) : Date.now();
    if (requestTokenId !== undefined && Number.isNaN(tokenId)) {
      return res.status(400).json({ error: 'Invalid tokenId provided' });
    }

    let listed = Boolean(requestListed) || false;
    let shouldSaveOnChain = contract && requestTokenId === undefined;
    if (shouldSaveOnChain) {
      const accounts = await web3.eth.getAccounts();
      const sender = backendSigner
        ? backendSigner.address
        : accounts.map((a) => a.toLowerCase()).includes(creator.toLowerCase())
        ? creator.toLowerCase()
        : accounts[0];
      
      const balance = BigInt(await web3.eth.getBalance(sender));
      const gasEstimate = BigInt(
        await contract.methods
          .mintNFT(tokenURI, `0x${fileHash}`, Boolean(isSoulbound))
          .estimateGas({ from: sender })
      );
      const gasPrice = BigInt(await web3.eth.getGasPrice());
      const totalCost = gasEstimate * gasPrice;
      if (balance < totalCost) {
        return res.status(400).json({
          error: `Sender ${sender} has insufficient ETH to cover gas. Balance ${web3.utils.fromWei(balance.toString(), 'ether')} ETH, estimated gas cost ${web3.utils.fromWei(totalCost.toString(), 'ether')} ETH.`,
          sender,
          balance: web3.utils.fromWei(balance.toString(), 'ether'),
          estimatedGas: gasEstimate.toString(),
          gasPrice: web3.utils.fromWei(gasPrice.toString(), 'gwei') + ' gwei'
        });
      }

      try {
        console.log(`\n🚀 MINTING NFT 🚀`);
        console.log(`Title: ${title}`);
        console.log(`Creator: ${creator}`);
        console.log(`Sender: ${sender}`);
        console.log(`Sender Balance: ${web3.utils.fromWei(balance.toString(), 'ether')} ETH`);
        console.log(`Soulbound: ${Boolean(isSoulbound)}`);
        console.log(`TokenURI: ${tokenURI}`);
        console.log(`FileHash: 0x${fileHash}`);
        console.log(`Estimated gas: ${gasEstimate.toString()}, gasPrice: ${web3.utils.fromWei(gasPrice.toString(), 'gwei')} gwei`);
        
        console.log(`Calling contract.methods.mintNFT(${tokenURI}, 0x${fileHash}, ${Boolean(isSoulbound)})`);
        const receipt = await contract.methods
          .mintNFT(tokenURI, `0x${fileHash}`, Boolean(isSoulbound))
          .send({ from: sender, gas: gasEstimate + 100000, gasPrice: gasPrice.toString() });
        
        const replacer = (key, value) => typeof value === 'bigint' ? value.toString() : value;
        console.log('Receipt:', JSON.stringify(receipt, replacer, 2));
        
        let mintEvent = null;
        if (receipt.events) {
          mintEvent = receipt.events.NFTMinted ||
            Object.values(receipt.events).find((ev) => ev && ev.event === "NFTMinted");
        }

        if (mintEvent && mintEvent.returnValues) {
          tokenId = Number(mintEvent.returnValues.tokenId);
        } else {
          const nextTokenId = await contract.methods.nextTokenId().call();
          tokenId = Number(nextTokenId) - 1;
        }
        
        console.log(`✅ Minted NFT #${tokenId}`);

        if (Boolean(isSoulbound) && Number(priceEth) > 0) {
          console.log(`Soulbound NFT #${tokenId} cannot be listed. Skipping listing step.`);
        } else if (Number(priceEth) > 0) {
          console.log(`Listing NFT #${tokenId} for ${priceEth} ETH`);
          await contract.methods
            .listNFT(tokenId, web3.utils.toWei(String(priceEth), "ether"))
            .send({ from: sender, gas: 3000000 });
          listed = true;
          console.log(`✅ Listed NFT #${tokenId}`);
        }
      } catch (contractError) {
        console.error("Contract execution error:", contractError.message);
        return res.status(400).json({ 
          error: `Smart contract error: ${contractError.message}`,
          details: contractError.toString()
        });
      }
    }

    const nft = await NFT.create({
      tokenId,
      title,
      description,
      creator: creator.toLowerCase(),
      owner: creator.toLowerCase(),
      priceEth: priceEth || 0,
      tokenURI,
      filePath: tokenURI,
      fileHash,
      pHash,
      duplicateFlag: Boolean(duplicateFlag),
      isSoulbound: Boolean(isSoulbound),
      listed,
      duplicateOf: []
    });

    const user = await getOrCreateUser(creator);
    user.trustScore += duplicateFlag ? -20 : 5;
    await user.save();

    res.json({ nft, trustScore: user.trustScore, trustLabel: trustLabel(user.trustScore), metadataUrl: `/metadata/${metadataFile}` });
  } catch (error) {
    console.error("Mint error:", error);
    res.status(500).json({ 
      error: error.message || "Failed to mint NFT",
      details: error.toString()
    });
  }
});

app.get("/nfts", async (req, res) => {
  try {
    const { creator, minPrice, maxPrice, sortBy = "createdAt" } = req.query;
    const query = {};
    if (creator) query.creator = creator.toLowerCase();
    if (minPrice || maxPrice) {
      query.priceEth = {};
      if (minPrice) query.priceEth.$gte = Number(minPrice);
      if (maxPrice) query.priceEth.$lte = Number(maxPrice);
    }

    const sort = sortBy === "popularity" ? { popularity: -1 } : { createdAt: -1 };
    const nfts = await NFT.find(query).sort(sort);
    res.json(nfts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/buy", async (req, res) => {
  try {
    const { tokenId, buyer, valueEth } = req.body;
    const nft = await NFT.findOne({ tokenId: Number(tokenId) });
    if (!nft) return res.status(404).json({ error: "NFT not found" });
    if (nft.isSoulbound) return res.status(400).json({ error: "Soulbound NFT cannot be bought" });

    // NFT is already bought on-chain by frontend, just update database
    const seller = await getOrCreateUser(nft.owner);
    seller.trustScore += 10;
    await seller.save();

    nft.owner = buyer.toLowerCase();
    nft.popularity += 1;
    nft.listed = false;
    await nft.save();

    const buyerTrust = await getOrCreateUser(buyer);

    res.json({
      nft,
      sellerTrust: seller.trustScore,
      buyerTrust: buyerTrust.trustScore,
      sellerLabel: trustLabel(seller.trustScore)
    });
  } catch (error) {
    console.error("Buy error:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/profile/:wallet", async (req, res) => {
  const wallet = req.params.wallet.toLowerCase();
  const user = await getOrCreateUser(wallet);
  const owned = await NFT.find({ owner: wallet });
  res.json({ wallet, trustScore: user.trustScore, trustLabel: trustLabel(user.trustScore), owned });
});

app.delete("/nft/:tokenId", async (req, res) => {
  try {
    const { tokenId } = req.params;
    const wallet = req.headers['x-wallet']?.toLowerCase();
    if (!wallet) return res.status(400).json({ error: "Wallet address required in x-wallet header" });

    const nft = await NFT.findOne({ tokenId: Number(tokenId) });
    if (!nft) return res.status(404).json({ error: "NFT not found in database" });
    if (nft.owner !== wallet) return res.status(403).json({ error: "Not the owner" });

    // Remove from database (NFT is already burned on-chain by frontend)
    await NFT.findByIdAndDelete(nft._id);

    // Update trust score (penalty for deleting)
    const user = await getOrCreateUser(wallet);
    user.trustScore = Math.max(0, user.trustScore - 5);
    await user.save();

    res.json({ message: "NFT deleted successfully", trustScore: user.trustScore });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
