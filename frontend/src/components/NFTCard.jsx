import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';

export default function NFTCard({ nft, onBuy }) {
  const [brokenImage, setBrokenImage] = useState(false);

  const imageSrc = useMemo(() => {
    const raw = nft.filePath || nft.tokenURI || '';
    if (!raw) return '';
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    if (raw.startsWith('ipfs://')) return `https://ipfs.io/ipfs/${raw.replace('ipfs://', '')}`;
    return `http://localhost:5000${raw}`;
  }, [nft.filePath, nft.tokenURI]);

  return (
    <motion.div whileHover={{ scale: 1.03 }} className="glass rounded-2xl p-4 shadow-xl shadow-purple-900/20">
      {!brokenImage && imageSrc ? (
        <img
          src={imageSrc}
          alt={nft.title}
          className="h-44 w-full rounded-xl object-cover"
          onError={() => setBrokenImage(true)}
        />
      ) : (
        <div className="flex h-44 w-full items-center justify-center rounded-xl bg-black/30 text-sm text-gray-400">
          Image unavailable
        </div>
      )}
      <h3 className="mt-3 text-lg font-semibold">{nft.title}</h3>
      <p className="line-clamp-2 text-sm text-gray-300">{nft.description}</p>
      <div className="mt-2 text-xs text-gray-400">Creator: {nft.creator.slice(0, 10)}...</div>
      <div className="mt-2 flex flex-wrap gap-2">
        <span className="rounded-full bg-cyan-600/20 px-2 py-1 text-xs">{nft.priceEth} ETH</span>
        <span className="rounded-full bg-emerald-500/20 px-2 py-1 text-xs">{nft.trustLabel || 'Trust TBD'}</span>
        {nft.isSoulbound && <span className="rounded-full bg-amber-500/20 px-2 py-1 text-xs">🔒 Soulbound</span>}
        {nft.duplicateFlag && <span className="rounded-full bg-red-500/20 px-2 py-1 text-xs">Potential Copy</span>}
      </div>
      <button
        className="mt-4 w-full rounded-lg bg-white/10 py-2 text-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
        onClick={() => onBuy(nft)}
        disabled={nft.isSoulbound}
      >
        {nft.isSoulbound ? 'Cannot Buy' : 'Buy NFT'}
      </button>
    </motion.div>
  );
}
