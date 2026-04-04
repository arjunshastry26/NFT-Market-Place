import { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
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

      const fd = new FormData();
      fd.append('file', file);

      const uploadRes = await axios.post('http://localhost:5000/upload', fd);
      if (!uploadRes.data.filePath) {
        toast.error('Upload failed, no file path returned');
        return;
      }

      if (uploadRes.data.duplicateFlag) {
        setDuplicateMsg('⚠ Potential copy detected (Hamming distance < 10). Minting is still allowed but flagged.');
        toast('Duplicate warning', { icon: '⚠️' });
      }

      await axios.post('http://localhost:5000/mint', {
        ...form,
        creator: wallet,
        tokenURI: uploadRes.data.filePath,
        fileHash: uploadRes.data.fileHash,
        pHash: uploadRes.data.pHash,
        duplicateFlag: uploadRes.data.duplicateFlag
      });

      toast.success('Mint successful');
      setForm({ title: '', description: '', priceEth: 1, isSoulbound: false });
      setFile(null);
      setPreview('');
      setDuplicateMsg('');
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.error || error.message || 'Mint failed');
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-3xl font-bold">Upload & Mint NFT</h1>
      <div className="glass rounded-2xl p-5">
        <div className="mb-3 rounded-xl border border-dashed border-cyan-400/50 p-6 text-center">
          <input
            type="file"
            onChange={(e) => {
              const picked = e.target.files[0];
              setFile(picked);
              setPreview(URL.createObjectURL(picked));
            }}
          />
          <p className="mt-2 text-sm text-gray-300">Drag-and-drop area (click input to choose file)</p>
        </div>
        {preview && <img src={preview} className="mb-4 h-64 w-full rounded-lg object-cover" />}
        <input className="mb-2 w-full rounded bg-black/30 p-2" placeholder="Title" onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea className="mb-2 w-full rounded bg-black/30 p-2" placeholder="Description" onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <input className="mb-2 w-full rounded bg-black/30 p-2" placeholder="Price in ETH" type="number" onChange={(e) => setForm({ ...form, priceEth: Number(e.target.value) })} />
        <label className="mb-4 flex items-center gap-2">
          <input type="checkbox" onChange={(e) => setForm({ ...form, isSoulbound: e.target.checked })} /> Soulbound NFT
        </label>
        {duplicateMsg && <p className="mb-3 rounded bg-red-500/20 p-2 text-sm">{duplicateMsg}</p>}
        <button className="w-full rounded bg-gradient-to-r from-fuchsia-500 to-cyan-500 py-2 font-semibold" onClick={handleUpload}>Mint NFT</button>
      </div>
    </div>
  );
}
