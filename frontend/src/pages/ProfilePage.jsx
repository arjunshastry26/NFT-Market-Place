import { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Web3 } from 'web3';
import { motion } from 'framer-motion';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from '../config/contract';

export default function ProfilePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const wallet = window.ethereum && (await window.ethereum.request({ method: 'eth_requestAccounts' }))[0];
      if (!wallet) return;
      const res = await axios.get(`http://localhost:5001/profile/${wallet}`);
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (nft) => {
    if (!confirm(`Are you sure you want to delete "${nft.title}"? This action cannot be undone.`)) return;

    try {
      const wallet = window.ethereum && (await window.ethereum.request({ method: 'eth_requestAccounts' }))[0];
      if (!wallet) {
        toast.error('Please connect your wallet');
        return;
      }

      // Burn the NFT on-chain
      const web3 = new Web3(window.ethereum);
      const contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);

      toast.loading('Burning NFT from blockchain...');
      const receipt = await contract.methods.burnNFT(nft.tokenId).send({ from: wallet });
      toast.dismiss();
      toast.success('NFT burned from blockchain');

      // Remove from database
      toast.loading('Removing from database...');
      await axios.delete(`http://localhost:5001/nft/${nft.tokenId}`, {
        headers: { 'x-wallet': wallet }
      });
      toast.dismiss();
      toast.success('NFT deleted successfully');
      loadProfile(); // Refresh profile
    } catch (error) {
      toast.dismiss();
      const errorMsg = error.response?.data?.error || error.message || 'Delete failed';
      console.error('Delete error:', errorMsg);
      toast.error(errorMsg);
    }
  };

  const trustPct = data ? Math.max(0, Math.min(100, data.trustScore)) : 0;
  const trustColor = data ? 
    data.trustScore >= 80 ? 'text-emerald-400' : 
    data.trustScore >= 50 ? 'text-yellow-400' : 
    'text-red-400' : '';
  const trustBgColor = data ? 
    data.trustScore >= 80 ? 'from-emerald-500 to-teal-600' : 
    data.trustScore >= 50 ? 'from-yellow-500 to-orange-600' : 
    'from-red-500 to-pink-600' : '';

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent">👤 My Profile</h1>
        <p className="text-gray-400 text-lg">Manage your NFTs and trust reputation</p>
      </motion.div>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={loadProfile}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 px-6 py-3 font-semibold text-white shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition disabled:opacity-50"
      >
        {loading ? (
          <>
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }} className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
            Loading...
          </>
        ) : (
          <>📱 Load My Profile</>
        )}
      </motion.button>

      {data && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }} className="space-y-6">
          <div className="backdrop-blur-sm border border-white/10 rounded-2xl p-8 bg-gradient-to-br from-slate-800/50 via-purple-900/30 to-slate-800/50">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <p className="text-sm text-gray-400">Wallet Address</p>
                <p className="text-lg font-mono text-cyan-300 break-all">{data.wallet}</p>
              </div>
              <div className="space-y-4">
                <p className="text-sm text-gray-400">Trust Score</p>
                <div className="space-y-3">
                  <div className="flex items-baseline gap-3">
                    <span className={`text-4xl font-bold ${trustColor}`}>{data.trustScore}</span>
                    <span className="text-gray-400">{data.trustLabel}</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-700/50 border border-white/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${trustPct}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className={`h-full bg-gradient-to-r ${trustBgColor} shadow-lg`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">My NFTs</h2>
            {data.owned.length === 0 ? (
              <div className="text-center py-12 backdrop-blur-sm border border-white/10 rounded-2xl bg-gradient-to-br from-slate-800/50 to-slate-900/50">
                <p className="text-gray-400 text-lg">You don't own any NFTs yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {data.owned.map((nft, i) => (
                  <motion.div
                    key={nft._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0, transition: { delay: i * 0.05 } }}
                    whileHover={{ x: 4 }}
                    className="group flex items-center justify-between backdrop-blur-sm border border-white/10 rounded-xl p-4 bg-gradient-to-r from-slate-800/40 via-purple-900/20 to-slate-800/40 hover:border-cyan-500/50 transition"
                  >
                    <div className="space-y-1 flex-1">
                      <p className="font-semibold text-white group-hover:text-cyan-300 transition">{nft.title}</p>
                      <p className="text-sm text-gray-400">Token ID: {nft.tokenId}</p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleDelete(nft)}
                      className="ml-4 rounded-lg bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-red-500/30 hover:shadow-red-500/50 transition"
                    >
                      🗑️ Delete
                    </motion.button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
