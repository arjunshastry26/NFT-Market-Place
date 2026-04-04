import { Link } from 'react-router-dom';
import { useState } from 'react';

export default function Navbar() {
  const [wallet, setWallet] = useState('');

  const connectWallet = async () => {
    if (!window.ethereum) return alert('Install MetaMask');
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
    setWallet(accounts[0]);
  };

  return (
    <header className="glass sticky top-0 z-10 border-b border-white/10">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <div className="text-xl font-bold text-cyan-300">🔷 TrustNFT Market</div>
        <div className="flex gap-4 text-sm">
          <Link to="/" className="hover:text-cyan-300">Marketplace</Link>
          <Link to="/upload" className="hover:text-cyan-300">Upload</Link>
          <Link to="/profile" className="hover:text-cyan-300">Profile</Link>
        </div>
        <button
          onClick={connectWallet}
          className="rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 px-4 py-2 text-sm font-semibold transition hover:scale-105"
        >
          {wallet ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}` : 'Connect Wallet'}
        </button>
      </nav>
    </header>
  );
}
