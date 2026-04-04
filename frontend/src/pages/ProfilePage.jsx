import { useState } from 'react';
import axios from 'axios';

export default function ProfilePage() {
  const [data, setData] = useState(null);

  const loadProfile = async () => {
    const wallet = window.ethereum && (await window.ethereum.request({ method: 'eth_requestAccounts' }))[0];
    if (!wallet) return;
    const res = await axios.get(`http://localhost:5000/profile/${wallet}`);
    setData(res.data);
  };

  const trustPct = data ? Math.max(0, Math.min(100, data.trustScore)) : 0;

  return (
    <div>
      <h1 className="mb-4 text-3xl font-bold">Profile</h1>
      <button className="mb-4 rounded bg-cyan-600 px-4 py-2" onClick={loadProfile}>Load My Profile</button>
      {data && (
        <div className="glass rounded-2xl p-5">
          <p className="text-sm">Wallet: {data.wallet}</p>
          <p className="mt-2">Trust Score: <span className="font-bold">{data.trustScore}</span> ({data.trustLabel})</p>
          <div className="mt-2 h-3 rounded bg-white/10">
            <div className="h-3 rounded bg-gradient-to-r from-purple-500 to-cyan-500" style={{ width: `${trustPct}%` }} />
          </div>
          <h2 className="mt-4 font-semibold">Owned NFTs</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {data.owned.map((nft) => (
              <li key={nft._id} className="rounded bg-black/20 p-2">{nft.title} #{nft.tokenId}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
