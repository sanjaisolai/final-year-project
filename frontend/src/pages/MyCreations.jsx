import { useEffect, useMemo, useState } from 'react';
import { FolderOpen, PlusSquare, CalendarDays, Fingerprint, AlertCircle, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCreationIds } from '../services/api';
import { useAuthContext } from '../context/AuthContext';
import { ensureNetwork, getContract } from '../web3/contract';

export default function MyCreations() {
  const { user } = useAuthContext();
  const [creations, setCreations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCreations() {
      if (!user?.aadhaar) {
        setCreations([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const { creation_ids: creationIds = [] } = await getCreationIds({
          aadhaar: user.aadhaar,
        });

        if (!creationIds.length) {
          if (active) setCreations([]);
          return;
        }

        await ensureNetwork();
        const contract = await getContract();

        const details = await Promise.allSettled(
          creationIds.map(async (id) => {
            const creation = await contract.getCreation(id);
            return {
              id: String(id),
              userName: creation.userName,
              aadhaarNumber: creation.aadhaarNumber,
              creationName: creation.creationName,
              creationDetails: creation.creationDetails,
              ipfsHash: creation.ipfsHash,
              timestamp: Number(creation.timestamp || 0),
            };
          })
        );

        const fulfilled = details
          .filter((item) => item.status === 'fulfilled')
          .map((item) => item.value);

        if (active) setCreations(fulfilled);
      } catch (err) {
        if (!active) return;

        if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
          setError('Unable to connect to backend. Please make sure FastAPI is running.');
        } else {
          setError(err?.message || 'Failed to load creations.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCreations();
    return () => {
      active = false;
    };
  }, [user?.aadhaar]);

  const hasCreations = useMemo(() => creations.length > 0, [creations]);

  return (
    <div className="p-6 md:p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <FolderOpen size={28} className="text-violet-400" />
            My Creations
          </h1>
          <p className="text-slate-400 text-sm mt-1">NFTs representing your registered intellectual property</p>
        </div>
        <Link
          to="/add-creation"
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <PlusSquare size={16} />
          Register New
        </Link>
      </div>

      {loading && (
        <div className="bg-[#1E293B] border border-[#334155] rounded-2xl p-10 flex items-center justify-center gap-3 text-slate-300">
          <Loader2 size={18} className="animate-spin text-violet-400" />
          Loading your creations...
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-500/10 border border-red-500/25 rounded-2xl p-6 flex items-start gap-2 text-red-400">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && hasCreations && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {creations.map((creation) => (
            <article
              key={creation.id}
              className="bg-[#1E293B] border border-[#334155] rounded-2xl p-5 hover:border-violet-500/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <h3 className="text-white font-semibold text-lg leading-tight">
                  {creation.creationName || `Creation #${creation.id}`}
                </h3>
                <span className="text-[11px] px-2 py-1 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20">
                  ID {creation.id}
                </span>
              </div>

              <p className="text-slate-400 text-sm mb-4 line-clamp-4 min-h-[80px]">
                {creation.creationDetails || 'No details available.'}
              </p>

              <div className="space-y-2 text-xs text-slate-400">
                <p className="flex items-center gap-1.5">
                  <Fingerprint size={13} className="text-violet-400" />
                  Aadhaar: {creation.aadhaarNumber || '-'}
                </p>
                <p className="flex items-center gap-1.5">
                  <CalendarDays size={13} className="text-violet-400" />
                  {creation.timestamp
                    ? new Date(creation.timestamp * 1000).toLocaleString()
                    : 'Timestamp unavailable'}
                </p>
              </div>

              {creation.ipfsHash && (
                <a
                  href={`https://ipfs.io/ipfs/${creation.ipfsHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-block text-xs text-violet-400 hover:text-violet-300 break-all"
                >
                  IPFS: {creation.ipfsHash}
                </a>
              )}
            </article>
          ))}
        </div>
      )}

      {!loading && !error && !hasCreations && (
        <div className="bg-[#1E293B] border border-dashed border-[#334155] rounded-2xl p-16 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mb-4">
            <FolderOpen size={28} className="text-violet-400" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No creations yet</h3>
          <p className="text-slate-400 text-sm mb-6 max-w-sm">
            Register your first intellectual property to get started. Each creation is minted as a unique NFT on-chain.
          </p>
          <Link
            to="/add-creation"
            className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            <PlusSquare size={16} />
            Register your first creation
          </Link>
        </div>
      )}
    </div>
  );
}
