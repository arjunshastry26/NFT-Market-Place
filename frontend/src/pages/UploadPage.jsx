import { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Web3 } from 'web3';
import { motion } from 'framer-motion';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from '../config/contract';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priceEth: 1, isSoulbound: false });
  const [duplicateMsg, setDuplicateMsg] = useState('');

  const handleUpload = async () => {
    try {
      if (!file) {
        toast.error('Please select a file before minting');
        return;
      }

      if (!window.ethereum) {
        toast.error('Please install MetaMask or another Web3 wallet');
        return;
      }

      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const wallet = accounts?.[0];
      if (!wallet) {
        toast.error('Wallet connection failed');
        return;
      }

      setLoading(true);
      const fd = new FormData();
      fd.append('file', file);

      const uploadRes = await axios.post('http://localhost:5001/upload', fd);
      if (!uploadRes.data.filePath) {
        toast.error('Upload failed, no file path returned');
        return;
      }

      if (uploadRes.data.duplicateFlag) {
        setDuplicateMsg('⚠️ Potential copy detected (Hamming distance < 10). Minting is still allowed but flagged.');
        toast('Duplicate warning', { icon: '⚠️' });
      }

      const web3 = new Web3(window.ethereum);
      const ethereumChainId = await window.ethereum.request({ method: 'eth_chainId' });
      const chainIdRaw = ethereumChainId || (await web3.eth.getChainId());
      const chainId = typeof chainIdRaw === 'string' && chainIdRaw.startsWith('0x') ? Number(chainIdRaw) : Number(chainIdRaw);
      const validGanacheIds = new Set([1337, 5777, 31337]);
      console.log('Chain check:', { ethereumChainId, chainIdRaw, chainId, networkVersion: window.ethereum.networkVersion });
      if (!validGanacheIds.has(chainId)) {
        throw new Error(
          `MetaMask must be connected to a local Ganache network. Current chainId: ${chainIdRaw}. ` +
          `Use Ganache RPC at http://127.0.0.1:7545 and import a funded Ganache account.`
        );
      }

      const contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);
      const deployedCode = await web3.eth.getCode(CONTRACT_ADDRESS);
      if (!deployedCode || deployedCode === '0x') {
        throw new Error(`No contract code found at ${CONTRACT_ADDRESS}. Confirm Ganache is running and the frontend is using the deployed contract address.`);
      }
      const connectedWallet = wallet.toLowerCase();
      const fileHashHex = uploadRes.data.fileHash.startsWith('0x') ? uploadRes.data.fileHash : `0x${uploadRes.data.fileHash}`;
      const nextTokenIdBeforeMint = await contract.methods.nextTokenId().call();
      const mintedTokenId = Number(nextTokenIdBeforeMint);
      const mintTx = contract.methods.mintNFT(uploadRes.data.filePath, fileHashHex, form.isSoulbound);
      const mintGasRaw = await mintTx.estimateGas({ from: connectedWallet });
      const mintGas = Number(mintGasRaw);
      const mintGasLimit = (mintGas + 100000).toString();

      const toastId = toast.loading('Sending mint transaction...', { duration: Infinity });
      let mintReceipt;
      try {
        mintReceipt = await mintTx
          .send({ from: connectedWallet, gas: mintGasLimit })
          .on('transactionHash', (hash) => {
            toast.loading(`Transaction sent: ${hash.slice(0, 10)}...`, { id: toastId, duration: Infinity });
          })
          .on('receipt', () => {
            toast.success('Mint transaction confirmed!', { id: toastId });
          });
      } catch (sendError) {
        toast.error('Mint transaction failed or was rejected', { id: toastId });
        throw sendError;
      }

      if (!mintReceipt || mintReceipt.status === false) {
        throw new Error('Mint transaction was mined but failed on-chain. Check MetaMask or Ganache logs.');
      }

      console.log('mintReceipt', mintReceipt);
      console.log('Pre-mint nextTokenId', nextTokenIdBeforeMint);

      if (Number.isNaN(mintedTokenId) || mintedTokenId < 0) {
        throw new Error('Unable to determine minted tokenId before mint. Check contract state or ABI.');
      }

      let listed = false;
      if (!form.isSoulbound && Number(form.priceEth) > 0) {
        const listingTx = contract.methods.listNFT(mintedTokenId, web3.utils.toWei(String(form.priceEth), 'ether'));
        const listGasRaw = await listingTx.estimateGas({ from: connectedWallet });
        const listGas = Number(listGasRaw);
        const listingId = toast.loading('Creating listing transaction...', { duration: Infinity });

        await listingTx
          .send({ from: connectedWallet, gas: (listGas + 100000).toString() })
          .on('transactionHash', (hash) => {
            toast.loading(`Listing sent: ${hash.slice(0, 10)}...`, { id: listingId, duration: Infinity });
          })
          .on('receipt', () => {
            toast.success('NFT listed successfully', { id: listingId });
          });

        listed = true;
      }

      const savingId = toast.loading('Saving NFT to backend...', { duration: Infinity });
      await axios.post('http://localhost:5001/mint', {
        ...form,
        creator: wallet,
        tokenURI: uploadRes.data.filePath,
        fileHash: uploadRes.data.fileHash,
        pHash: uploadRes.data.pHash,
        duplicateFlag: uploadRes.data.duplicateFlag,
        tokenId: mintedTokenId,
        transactionHash: mintReceipt.transactionHash,
        listed
      });
      toast.success('🎉 Mint successful!', { id: savingId });

      toast.dismiss();
      toast.success('🎉 Mint successful!');
      setForm({ title: '', description: '', priceEth: 1, isSoulbound: false });
      setFile(null);
      setPreview('');
      setDuplicateMsg('');
    } catch (error) {
      toast.dismiss();
      console.error(error);
      const errorMsg = error.response?.data?.error || error.response?.data?.details || error.message || 'Mint failed';
      toast.error(errorMsg, { duration: 5 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent">✨ Mint Your NFT</h1>
        <p className="text-gray-400 text-lg">Create and list your unique digital artwork</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }} className="backdrop-blur-sm border border-white/10 rounded-2xl p-8 bg-gradient-to-br from-slate-800/50 via-purple-900/30 to-slate-800/50 space-y-6">
        
        <div className="space-y-4">
          <label className="block">
            <div className="relative group rounded-xl border-2 border-dashed border-cyan-400/50 hover:border-cyan-400 transition p-8 text-center cursor-pointer bg-slate-700/20 hover:bg-slate-700/40">
              <input
                type="file"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={(e) => {
                  const picked = e.target.files[0];
                  if (picked) {
                    setFile(picked);
                    setPreview(URL.createObjectURL(picked));
                  }
                }}
                accept="image/*"
              />
              <motion.div className="space-y-2" whileHover={{ scale: 1.05 }}>
                <p className="text-3xl">🖼️</p>
                <p className="text-sm font-semibold text-cyan-300">Click to upload or drag-and-drop</p>
                <p className="text-xs text-gray-400">PNG, JPG, GIF up to 10MB</p>
              </motion.div>
            </div>
          </label>
          
          {preview && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="relative group">
              <img src={preview} alt="preview" className="h-64 w-full rounded-xl object-cover shadow-2xl shadow-purple-500/30" />
              <motion.button
                whileHover={{ scale: 1.1 }}
                onClick={() => { setFile(null); setPreview(''); }}
                className="absolute top-2 right-2 bg-red-600/80 hover:bg-red-700 rounded-lg p-2 text-white transition"
              >
                ✕
              </motion.button>
            </motion.div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">📝 Title</label>
            <input
              className="w-full rounded-lg bg-slate-700/50 border border-white/10 px-4 py-3 text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition"
              placeholder="My Awesome NFT"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">📖 Description</label>
            <textarea
              className="w-full rounded-lg bg-slate-700/50 border border-white/10 px-4 py-3 text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition resize-none"
              placeholder="Tell the story behind your NFT..."
              rows="4"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">💰 Price (ETH)</label>
            <input
              className="w-full rounded-lg bg-slate-700/50 border border-white/10 px-4 py-3 text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition"
              placeholder="1.5"
              type="number"
              step="0.01"
              min="0"
              value={form.priceEth}
              onChange={(e) => setForm({ ...form, priceEth: Number(e.target.value) })}
              disabled={form.isSoulbound}
            />
            {form.isSoulbound && (
              <p className="mt-2 text-xs text-amber-300">Soulbound NFTs cannot be listed, so price is ignored.</p>
            )}
          </div>

          <label className="flex items-center gap-3 p-4 rounded-lg bg-slate-700/30 border border-amber-500/30 hover:border-amber-500/50 cursor-pointer transition">
            <input
              type="checkbox"
              className="w-5 h-5 rounded accent-amber-500"
              checked={form.isSoulbound}
              onChange={(e) => setForm({ ...form, isSoulbound: e.target.checked, priceEth: e.target.checked ? 0 : form.priceEth })}
            />
            <div>
              <p className="font-semibold text-white">🔒 Soulbound NFT</p>
              <p className="text-xs text-gray-400">Cannot be transferred or sold</p>
            </div>
          </label>
        </div>

        {duplicateMsg && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-amber-500/20 border border-amber-500/50 p-4">
            <p className="text-sm text-amber-200">{duplicateMsg}</p>
          </motion.div>
        )}

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleUpload}
          disabled={loading || !file || !form.title}
          className={`w-full rounded-lg py-3 font-semibold text-white transition-all ${
            loading || !file || !form.title
              ? 'bg-slate-600/50 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-700 hover:to-cyan-600 shadow-lg shadow-purple-500/40 hover:shadow-purple-500/60'
          }`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }} className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
              Minting...
            </div>
          ) : (
            '✨ Mint NFT'
          )}
        </motion.button>
      </motion.div>
    </div>
  );
}
