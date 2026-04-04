import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';

export default function Navbar() {
  const [wallet, setWallet] = useState('');
  const location = useLocation();

  const connectWallet = async () => {
    if (!window.ethereum) return alert('Install MetaMask');
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
    setWallet(accounts[0]);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-10 backdrop-blur-md border-b border-white/10 bg-gradient-to-r from-slate-900/80 via-purple-900/40 to-slate-900/80">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">✨ TrustNFT</motion.div>
        <div className="flex gap-8 text-sm font-medium">
          {[['/', 'Marketplace'], ['/upload', 'Upload'], ['/profile', 'Profile']].map(([path, label]) => (
            <Link key={path} to={path} className="relative group">
              <span className={`transition ${isActive(path) ? 'text-cyan-400' : 'text-gray-300 group-hover:text-cyan-300'}`}>{label}</span>
              {isActive(path) && <motion.div layoutId="underline" className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
            </Link>
          ))}
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={connectWallet}
          className="rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-700 hover:to-cyan-600 px-6 py-2.5 text-sm font-semibold transition shadow-lg shadow-purple-500/40 hover:shadow-purple-500/60"
        >
          {wallet ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}` : 'Connect Wallet'}
        </motion.button>
      </nav>
    </header>
  );
}
