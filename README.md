# TrustNFT Marketplace (Truffle + Ganache + React + Express + MongoDB)

A demo-ready college-lab NFT marketplace with:
- ERC-721 minting/listing/buying
- Soulbound NFT restriction
- Duplicate image detection via perceptual hash (pHash + Hamming distance)
- Trust score system in backend

## Project structure

```bash
.
├── contracts/
│   └── NFTMarketplace.sol
├── migrations/
│   └── 1_deploy_contracts.js
├── test/
│   └── NFTMarketplace.test.js
├── truffle-config.js
├── backend/
│   ├── server.js
│   ├── models/
│   │   ├── NFT.js
│   │   └── UserTrust.js
│   ├── uploads/
│   └── metadata/
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   └── NFTCard.jsx
    │   └── pages/
    │       ├── MarketplacePage.jsx
    │       ├── UploadPage.jsx
    │       └── ProfilePage.jsx
```

## 1) Ganache setup (mandatory)

1. Start **Ganache GUI** (or ganache-cli) on:
   - RPC URL: `http://127.0.0.1:7545`
   - Network ID: `1337` (or any value; truffle uses `*`)
2. Copy one account address and private key from Ganache.
3. Keep Ganache running while testing demo flows.

## 2) Smart contract setup (Truffle)

```bash
npm install
npx truffle compile
npx truffle migrate --network development
npx truffle test
```

## 3) Backend setup (Node + MongoDB)

```bash
cd backend
npm install
cp .env.example .env  # create manually if file doesn't exist
npm run dev
```

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/nft_market
RPC_URL=http://127.0.0.1:7545
CONTRACT_ADDRESS=<deployed_contract_address>
CONTRACT_ABI=<paste compiled abi json array in one line>
```

### Backend APIs
- `POST /upload`: upload file, SHA-256 hash, pHash, duplicate detection
- `POST /mint`: mint NFT + metadata + trust score update (+5 original, -20 duplicate)
- `GET /nfts`: fetch NFTs + creator/price/popularity filtering
- `POST /buy`: buy NFT and update trust (+10 seller)
- `GET /profile/:wallet`: wallet trust score + owned NFTs

## 4) Frontend setup (React + Tailwind)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## 5) Seed database with cool demo NFTs

From the repo root:

```bash
cd backend
npm install
npm run seed
```

What this does:
- Inserts 3 demo NFTs (`Neon Samurai`, `Aurora Whale`, `Soulbound Diploma`) with image URLs so cards look populated immediately.
- Upserts trust scores for demo creator wallets using the same logic (+5 original / -20 flagged duplicate).

After seeding, open Marketplace and click **Apply Filters** to refresh cards.

## Duplicate detection details (novel feature)

- We compute pHash (`sharp-phash`) for uploaded images.
- pHash values are compared against existing NFTs via Hamming distance.
- **Threshold:** `< 10` means a likely visual duplicate (flag as `Potential Copy`).
- Why 10? In a 64-bit perceptual hash, small edits typically keep distance low; threshold 10 works well for classroom demos balancing false positives/false negatives.

## Smart contract behavior

- `mintNFT(tokenURI, fileHash, isSoulbound)` creates ERC-721 tokens.
- `listNFT(tokenId, price)` lists NFT for ETH purchase.
- `buyNFT(tokenId)` validates payment and transfers ownership.
- `transferNFT(tokenId, to)` custom transfer helper.
- Soulbound restriction blocks:
  - `transferFrom`
  - `safeTransferFrom`
  - `listNFT`
  - `buyNFT`

## Demo walkthrough

1. Start Ganache and MongoDB.
2. Compile/migrate contract with Truffle.
3. Start backend (`localhost:5000`) and frontend (`localhost:5173`).
4. Connect MetaMask to Ganache account.
5. Upload image on Upload page:
   - Backend computes SHA-256 + pHash
   - Duplicate flag appears if Hamming distance `< 10`
6. Mint NFT:
   - Metadata stores title/description/creator/timestamp/file hash
   - Contract emits `NFTMinted`
7. In Marketplace, list and buy NFT using another Ganache account.
8. Open Profile page to view trust score label:
   - High Trust / Medium / Low


## Troubleshooting: marketplace shows no images

If you only see the filter bar and no cards/images:

1. You likely have no minted NFTs yet — go to **Upload** and mint one first.
2. Confirm backend is running (`http://localhost:5000`) because images are served from `/uploads`.
3. Confirm MongoDB is running and `GET /nfts` returns data.
4. Reopen Marketplace and click **Apply Filters** with empty filters.

## Notes

- Storage is local for easy college-lab setup. You can swap local `tokenURI` with IPFS CIDs later.
- Soulbound NFTs are mintable but non-transferable/non-sellable.
