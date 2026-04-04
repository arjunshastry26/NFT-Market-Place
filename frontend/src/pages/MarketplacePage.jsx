import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Web3 } from 'web3';
import { motion } from 'framer-motion';
import NFTCard from '../components/NFTCard';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from '../config/contract';

export default function MarketplacePage() {
  const [nfts, setNfts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ creator: '', maxPrice: '', sortBy: 'createdAt' });

  const fetchNFTs = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('http://localhost:5001/nfts', { params: filters });
      setNfts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNFTs();
  }, []);

  const handleBuy = async (nft) => {
    const wallet = window.ethereum && (await window.ethereum.request({ method: 'eth_requestAccounts' }))[0];
    if (!wallet) {
      toast.error('Please connect your wallet');
      return;
    }

    try {
      // Buy the NFT on-chain
      const web3 = new Web3(window.ethereum);
      const contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);

      toast.loading('Purchasing NFT...');
      const priceWei = web3.utils.toWei(String(nft.priceEth), 'ether');
      
      // Manually encode the function call
      const encodedFunctionCall = contract.methods.buyNFT(nft.tokenId).encodeABI();
      
      // Send transaction with explicit data encoding
      const transactionObject = {
        to: CONTRACT_ADDRESS,
        from: wallet,
        value: priceWei,
        data: encodedFunctionCall,
        gas: 3000000
      };
      
      const txHash = await web3.eth.sendTransaction(transactionObject);
      
      toast.dismiss();
      toast.success('Purchase completed on-chain');

      // Update backend database
      toast.loading('Updating database...');
      await axios.post('http://localhost:5001/buy', { tokenId: nft.tokenId, buyer: wallet, valueEth: nft.priceEth });
      toast.dismiss();
      toast.success('Purchase completed');
      fetchNFTs();
    } catch (error) {
      toast.dismiss();
      const errorMsg = error.response?.data?.error || error.message || 'Purchase failed';
      console.error('Buy error:', errorMsg);
      toast.error(errorMsg);
    }
  };

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent">🏪 Marketplace</h1>
        <p className="text-gray-400 text-lg">Discover and collect unique NFTs</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }} className="backdrop-blur-sm border border-white/10 rounded-2xl p-6 bg-gradient-to-r from-slate-800/40 via-purple-900/30 to-slate-800/40">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">Creator Address</label>
            <input
              className="w-full rounded-lg bg-slate-700/50 border border-white/10 px-4 py-2.5 text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition"
              placeholder="0x..."
              onChange={(e) => setFilters({ ...filters, creator: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">Max Price (ETH)</label>
            <input
              className="w-full rounded-lg bg-slate-700/50 border border-white/10 px-4 py-2.5 text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition"
              placeholder="100"
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">Sort By</label>
            <select
              className="w-full rounded-lg bg-slate-700/50 border border-white/10 px-4 py-2.5 text-white focus:border-cyan-500/50 focus:outline-none transition"
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
            >
              <option value="createdAt">🆕 Newest</option>
              <option value="popularity">🔥 Popularity</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">&nbsp;</label>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 px-4 py-2.5 font-semibold text-white shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition"
              onClick={fetchNFTs}
            >
              🔍 Search
            </motion.button>
          </div>
        </div>
      </motion.div>

      {loading ? (
        <div className="flex justify-center items-center h-40">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }} className="w-12 h-12 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full" />
        </div>
      ) : nfts.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-400 text-lg">No NFTs found</p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { staggerChildren: 0.1 } }} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {nfts.map((nft, i) => (
            <motion.div key={nft.tokenId} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}>
              <NFTCard nft={nft} onBuy={handleBuy} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
