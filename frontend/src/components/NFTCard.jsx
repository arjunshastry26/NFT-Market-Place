import { motion } from 'framer-motion';

export default function NFTCard({ nft, onBuy }) {
  return (
    <motion.div whileHover={{ scale: 1.03 }} className="glass rounded-2xl p-4 shadow-xl shadow-purple-900/20">
      <img src={`http://localhost:5000${nft.filePath}`} alt={nft.title} className="h-44 w-full rounded-xl object-cover" />
      <h3 className="mt-3 text-lg font-semibold">{nft.title}</h3>
      <p className="line-clamp-2 text-sm text-gray-300">{nft.description}</p>
      <div className="mt-2 text-xs text-gray-400">Creator: {nft.creator.slice(0, 10)}...</div>
      <div className="mt-2 flex flex-wrap gap-2">
        <span className="rounded-full bg-cyan-600/20 px-2 py-1 text-xs">{nft.priceEth} ETH</span>
        <span className="rounded-full bg-emerald-500/20 px-2 py-1 text-xs">{nft.trustLabel || 'Trust TBD'}</span>
        {!nft.listed && <span className="rounded-full bg-slate-500/20 px-2 py-1 text-xs">Not Listed</span>}
        {nft.isSoulbound && <span className="rounded-full bg-amber-500/20 px-2 py-1 text-xs">🔒 Soulbound</span>}
        {nft.duplicateFlag && <span className="rounded-full bg-red-500/20 px-2 py-1 text-xs">Potential Copy</span>}
      </div>
      <button
        className="mt-4 w-full rounded-lg bg-white/10 py-2 text-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
        onClick={() => onBuy(nft)}
        disabled={nft.isSoulbound || !nft.listed}
      >
        {nft.isSoulbound ? 'Cannot Buy' : !nft.listed ? 'Not Listed' : 'Buy NFT'}
      </button>
    </motion.div>
  );
}
