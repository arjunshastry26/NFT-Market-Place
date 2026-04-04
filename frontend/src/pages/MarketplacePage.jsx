import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import NFTCard from '../components/NFTCard';

export default function MarketplacePage() {
  const [nfts, setNfts] = useState([]);
  const [filters, setFilters] = useState({ creator: '', maxPrice: '', sortBy: 'createdAt' });

  const fetchNFTs = async () => {
    const { data } = await axios.get('http://localhost:5000/nfts', { params: filters });
    setNfts(data);
  };

  useEffect(() => {
    fetchNFTs();
  }, []);

  const handleBuy = async (nft) => {
    const wallet = window.ethereum && (await window.ethereum.request({ method: 'eth_requestAccounts' }))[0];
    await axios.post('http://localhost:5000/buy', { tokenId: nft.tokenId, buyer: wallet, valueEth: nft.priceEth });
    toast.success('Purchase completed');
    fetchNFTs();
  };

  return (
    <div>
      <h1 className="mb-4 text-3xl font-bold">Marketplace</h1>
      <div className="glass mb-5 grid grid-cols-1 gap-3 rounded-2xl p-4 md:grid-cols-4">
        <input className="rounded bg-black/30 p-2" placeholder="Creator" onChange={(e) => setFilters({ ...filters, creator: e.target.value })} />
        <input className="rounded bg-black/30 p-2" placeholder="Max Price" onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
        <select className="rounded bg-black/30 p-2" onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}>
          <option value="createdAt">Newest</option>
          <option value="popularity">Popularity</option>
        </select>
        <button className="rounded bg-cyan-600 p-2" onClick={fetchNFTs}>Apply Filters</button>
      </div>
      {nfts.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-gray-300">
          No NFTs yet. Mint one from the Upload page to see image cards here.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {nfts.map((nft) => <NFTCard key={nft.tokenId} nft={nft} onBuy={handleBuy} />)}
        </div>
      )}
    </div>
  );
}
