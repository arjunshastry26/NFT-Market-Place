import { Route, Routes } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from './components/Navbar';
import MarketplacePage from './pages/MarketplacePage';
import UploadPage from './pages/UploadPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-900 to-slate-950 text-gray-100">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"
          animate={{ y: [0, 50, 0] }}
          transition={{ duration: 10, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"
          animate={{ y: [0, -50, 0] }}
          transition={{ duration: 10, repeat: Infinity }}
        />
      </div>

      <Navbar />
      
      <main className="relative mx-auto max-w-7xl px-4 py-8 z-10">
        <Routes>
          <Route path="/" element={<MarketplacePage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </main>

      {/* Footer */}
      <motion.footer initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="relative border-t border-white/10 bg-gradient-to-r from-slate-900/50 to-purple-900/50 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent mb-2">TrustNFT</h3>
              <p className="text-sm text-gray-400">The future of digital trust and NFT trading</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Features</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>🔗 Web3 Integration</li>
                <li>👤 Trust Scoring System</li>
                <li>🔒 Smart Contract Ownership</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Technology</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>Solidity Smart Contracts</li>
                <li>React + Vite Frontend</li>
                <li>MongoDB Backend</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-white/5 text-center text-sm text-gray-500">
            <p>© 2026 TrustNFT Market. Built with <span className="text-cyan-400">✨</span></p>
          </div>
        </div>
      </motion.footer>
    </div>
  );
}
