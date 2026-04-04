import { motion } from 'framer-motion';

export default function NFTCard({ nft, onBuy }) {
  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="group relative overflow-hidden rounded-2xl backdrop-blur-sm border border-white/10 bg-gradient-to-br from-slate-800/50 via-purple-900/30 to-slate-900/50 shadow-2xl hover:shadow-2xl hover:shadow-purple-500/30 transition-all duration-300"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 via-purple-500/0 to-cyan-500/0 group-hover:from-cyan-500/10 group-hover:to-purple-500/10 transition-all duration-300" />
      
      <div className="relative p-4">
        <div className="relative overflow-hidden rounded-xl mb-4">
          <img
            src={`http://localhost:5001${nft.filePath}`}
            alt={nft.title}
            className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300" />
        </div>

        <h3 className="text-lg font-bold text-white truncate group-hover:text-cyan-300 transition">{nft.title}</h3>
        <p className="line-clamp-2 text-sm text-gray-400 mt-1">{nft.description}</p>
        
        <div className="mt-3 text-xs text-gray-500">by {nft.creator.slice(0, 8)}...</div>

        <div className="mt-4 flex flex-wrap gap-2">
          <motion.span whileHover={{ scale: 1.05 }} className="inline-block rounded-full bg-gradient-to-r from-cyan-500/30 to-blue-500/30 border border-cyan-500/50 px-3 py-1.5 text-xs font-semibold text-cyan-300">
            💰 {nft.priceEth} ETH
          </motion.span>
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold border ${
            nft.trustLabel?.includes('High') ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' :
            nft.trustLabel?.includes('Medium') ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-300' :
            'bg-red-500/20 border-red-500/50 text-red-300'
          }`}>
            🏆 {nft.trustLabel || 'TBD'}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {nft.isSoulbound && <span className="rounded-lg bg-amber-500/20 border border-amber-500/50 px-2 py-1 text-xs text-amber-300 font-semibold">🔒 Soulbound</span>}
          {nft.duplicateFlag && <span className="rounded-lg bg-red-500/20 border border-red-500/50 px-2 py-1 text-xs text-red-300 font-semibold">⚠️ Flag</span>}
          {!nft.listed && <span className="rounded-lg bg-slate-500/20 border border-slate-500/50 px-2 py-1 text-xs text-slate-300 font-semibold">📍 Off Market</span>}
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onBuy(nft)}
          disabled={nft.isSoulbound || !nft.listed}
          className={`mt-4 w-full rounded-lg py-2.5 font-semibold text-sm transition-all duration-300 ${
            nft.isSoulbound || !nft.listed
              ? 'bg-slate-600/50 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-700 hover:to-cyan-600 text-white shadow-lg shadow-purple-500/40 hover:shadow-purple-500/60'
          }`}
        >
          {nft.isSoulbound ? '🔒 Locked' : !nft.listed ? '📍 Not Listed' : '🛍️ Buy Now'}
        </motion.button>
      </div>
    </motion.div>
  );
}
