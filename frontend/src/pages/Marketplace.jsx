import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, FileText, Loader2, ShoppingCart, Store } from 'lucide-react';
import { ethers } from 'ethers';
import { buyLicense, getMarketplaceListings } from '../services/api';
import { ensureNetwork, getContract, getSigner } from '../web3/contract';
import { useAuthContext } from '../context/AuthContext';

function formatDuration(days) {
  if (days === null || days === undefined) return 'Permanent';
  if (Number(days) === 30) return '30 days (Monthly)';
  if (Number(days) === 365) return '365 days (Yearly)';
  return `${days} days`;
}

function formatTimestamp(timestamp) {
  const value = Number(timestamp);
  if (!value || Number.isNaN(value)) return 'Timestamp unavailable';
  return new Date(value * 1000).toLocaleString();
}

export default function Marketplace() {
  const { user } = useAuthContext();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');
  const [chainError, setChainError] = useState('');
  const [purchaseError, setPurchaseError] = useState('');
  const [purchaseSuccess, setPurchaseSuccess] = useState('');
  const [selectedForPurchase, setSelectedForPurchase] = useState(null);
  const [purchasePending, setPurchasePending] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadMarketplace() {
      setLoading(true);
      setBackendError('');
      setChainError('');
      setPurchaseError('');

      try {
        const baseListings = await getMarketplaceListings(user?.aadhaar);

        if (!active) return;

        const initialRows = (baseListings || []).map((listing) => ({
          ...listing,
          creationName: '',
          creationDetails: '',
          ipfsHash: '',
          userName: '',
          timestamp: 0,
          metadataLoading: true,
        }));

        setListings(initialRows);

        if (!initialRows.length) {
          setLoading(false);
          return;
        }

        let contract;
        try {
          await ensureNetwork();
          contract = await getContract();
        } catch {
          if (!active) return;
          setChainError('Blockchain metadata unavailable. Showing database listing details only.');
          setListings((prev) =>
            prev.map((item) => ({
              ...item,
              metadataLoading: false,
            }))
          );
          setLoading(false);
          return;
        }

        const mergedRows = await Promise.all(
          initialRows.map(async (listing) => {
            try {
              const creation = await contract.getCreation(listing.blockchain_id);
              return {
                ...listing,
                creationName: creation.creationName || '',
                creationDetails: creation.creationDetails || '',
                ipfsHash: creation.ipfsHash || '',
                userName: creation.userName || '',
                timestamp: Number(creation.timestamp || 0),
                metadataLoading: false,
              };
            } catch {
              return {
                ...listing,
                metadataLoading: false,
              };
            }
          })
        );

        if (!active) return;

        const missingMetadataCount = mergedRows.filter((row) => !row.creationName && !row.ipfsHash).length;
        if (missingMetadataCount > 0) {
          setChainError('Some blockchain metadata could not be loaded. Partial data is displayed.');
        }

        setListings(mergedRows);
      } catch (err) {
        if (!active) return;

        if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
          setBackendError('Unable to connect to backend. Please make sure FastAPI is running.');
        } else {
          setBackendError(err?.message || 'Failed to load marketplace listings.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMarketplace();

    return () => {
      active = false;
    };
  }, [user?.aadhaar]);

  const isEmpty = useMemo(() => !loading && !backendError && listings.length === 0, [loading, backendError, listings.length]);

  function openPurchaseModal(listing) {
    setPurchaseError('');
    setPurchaseSuccess('');
    setSelectedForPurchase(listing);
  }

  function closePurchaseModal() {
    if (purchasePending) return;
    setSelectedForPurchase(null);
  }

  async function handleConfirmPurchase() {
    if (!selectedForPurchase) return;

    if (!user?.aadhaar) {
      setPurchaseError('Please login before purchasing a license.');
      return;
    }

    if (!selectedForPurchase.seller_wallet_address) {
      setPurchaseError('Creator wallet address is missing for this listing.');
      return;
    }

    try {
      setPurchasePending(true);
      setPurchaseError('');
      setPurchaseSuccess('');

      await ensureNetwork();
      const signer = await getSigner();

      const tx = await signer.sendTransaction({
        to: selectedForPurchase.seller_wallet_address,
        value: ethers.parseEther(String(selectedForPurchase.price_eth)),
      });

      await tx.wait();

      await buyLicense({
        buyer_aadhaar: user.aadhaar,
        creation_id: selectedForPurchase.id,
        transaction_hash: tx.hash,
      });

      setPurchaseSuccess(`License purchased successfully. Tx: ${tx.hash}`);
      setSelectedForPurchase(null);
      setListings((prev) => prev.filter((item) => item.id !== selectedForPurchase.id));
    } catch (err) {
      const message = (err?.message || '').toLowerCase();
      if (err?.code === 4001 || message.includes('user rejected') || message.includes('rejected the request')) {
        setPurchaseError('Transaction was rejected in MetaMask.');
      } else if (message.includes('insufficient funds')) {
        setPurchaseError('Insufficient wallet balance to complete this purchase.');
      } else if (message.includes('failed to fetch')) {
        setPurchaseError('Purchase record could not be stored because backend is unreachable.');
      } else {
        setPurchaseError(err?.message || 'Purchase failed. Please try again.');
      }
    } finally {
      setPurchasePending(false);
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
          <Store size={28} className="text-violet-400" />
          Marketplace
        </h1>
        <p className="text-slate-400 text-sm mt-1">Browse active license listings backed by on-chain metadata</p>
      </div>

      {loading && (
        <div className="bg-[#1E293B] border border-[#334155] rounded-2xl p-10 flex items-center justify-center gap-3 text-slate-300">
          <Loader2 size={18} className="animate-spin text-violet-400" />
          Loading marketplace listings...
        </div>
      )}

      {!loading && backendError && (
        <div className="bg-red-500/10 border border-red-500/25 rounded-2xl p-6 flex items-start gap-2 text-red-400">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p className="text-sm">{backendError}</p>
        </div>
      )}

      {!loading && !backendError && chainError && (
        <div className="mb-5 bg-amber-500/10 border border-amber-500/25 rounded-2xl p-4 flex items-start gap-2 text-amber-300">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <p className="text-sm">{chainError}</p>
        </div>
      )}

      {!loading && !backendError && purchaseError && (
        <div className="mb-5 bg-red-500/10 border border-red-500/25 rounded-2xl p-4 flex items-start gap-2 text-red-400">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <p className="text-sm">{purchaseError}</p>
        </div>
      )}

      {!loading && !backendError && purchaseSuccess && (
        <div className="mb-5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-4 flex items-start gap-2 text-emerald-300">
          <ShoppingCart size={16} className="shrink-0 mt-0.5" />
          <p className="text-sm break-all">{purchaseSuccess}</p>
        </div>
      )}

      {isEmpty && (
        <div className="bg-[#1E293B] border border-dashed border-[#334155] rounded-2xl p-16 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mb-4">
            <Store size={28} className="text-violet-400" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No listings available</h3>
          <p className="text-slate-400 text-sm max-w-sm">
            There are currently no active license listings in the marketplace.
          </p>
        </div>
      )}

      {!loading && !backendError && listings.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {listings.map((listing) => (
            <article
              key={listing.id}
              className="bg-[#1E293B] border border-[#334155] rounded-2xl p-5 hover:border-violet-500/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <h3 className="text-white font-semibold text-lg leading-tight line-clamp-2">
                  {listing.creationName || `Creation #${listing.blockchain_id}`}
                </h3>
                <span className="text-[11px] px-2 py-1 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20 whitespace-nowrap">
                  Listing #{listing.id}
                </span>
              </div>

              <p className="text-slate-400 text-sm line-clamp-3 min-h-[60px] mb-4">
                {listing.creationDetails || 'Creation description is unavailable from blockchain metadata.'}
              </p>

              <div className="space-y-2 text-sm">
                <p className="text-slate-200">
                  <span className="text-slate-400">Creator:</span>{' '}
                  {listing.userName || `Aadhaar ${listing.owner_aadhaar}`}
                </p>
                <p className="text-slate-200">
                  <span className="text-slate-400">License Type:</span> {listing.license_type}
                </p>
                <p className="text-slate-200">
                  <span className="text-slate-400">Price:</span>{' '}
                  {listing.price_inr !== null ? `INR ${Number(listing.price_inr).toFixed(2)}` : 'INR -'}{' '}
                  ({Number(listing.price_eth).toFixed(9)} ETH)
                </p>
                <p className="text-slate-200">
                  <span className="text-slate-400">Duration:</span> {formatDuration(listing.duration_days)}
                </p>
                <p className="text-slate-500 text-xs">
                  {formatTimestamp(listing.timestamp)}
                </p>
              </div>

              <div className="mt-5 flex items-center gap-2">
                <a
                  href={listing.ipfsHash ? `http://localhost:8080/ipfs/${listing.ipfsHash}` : '#'}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => {
                    if (!listing.ipfsHash) e.preventDefault();
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors ${
                    listing.ipfsHash
                      ? 'border-violet-500/40 text-violet-300 hover:bg-violet-500/10'
                      : 'border-[#334155] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <FileText size={15} />
                  View File
                </a>
                <button
                  type="button"
                  onClick={() => openPurchaseModal(listing)}
                  disabled={!user || purchasePending}
                  className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    !user || purchasePending
                      ? 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
                      : 'bg-violet-600 text-white hover:bg-violet-500'
                  }`}
                >
                  <ShoppingCart size={15} />
                  {user ? 'Buy License' : 'Login to Buy'}
                </button>
              </div>

              {listing.metadataLoading && (
                <p className="mt-3 text-xs text-slate-500">Loading blockchain metadata...</p>
              )}
            </article>
          ))}
        </div>
      )}

      {selectedForPurchase && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#1E293B] border border-[#334155] rounded-2xl p-6">
            <h3 className="text-white font-semibold text-lg mb-1">Confirm License Purchase</h3>
            <p className="text-slate-400 text-sm mb-5">Please confirm this MetaMask payment.</p>

            <div className="space-y-2 text-sm mb-5">
              <p className="text-slate-200">
                <span className="text-slate-400">Creation:</span>{' '}
                {selectedForPurchase.creationName || `Creation #${selectedForPurchase.blockchain_id}`}
              </p>
              <p className="text-slate-200">
                <span className="text-slate-400">License Type:</span> {selectedForPurchase.license_type}
              </p>
              <p className="text-slate-200">
                <span className="text-slate-400">Price:</span>{' '}
                {selectedForPurchase.price_inr !== null
                  ? `INR ${Number(selectedForPurchase.price_inr).toFixed(2)}`
                  : 'INR -'}{' '}
                ({Number(selectedForPurchase.price_eth).toFixed(9)} ETH)
              </p>
              <p className="text-slate-200 break-all">
                <span className="text-slate-400">Recipient Wallet:</span> {selectedForPurchase.seller_wallet_address}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closePurchaseModal}
                disabled={purchasePending}
                className="px-4 py-2 rounded-xl border border-[#334155] text-slate-300 text-sm disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                disabled={purchasePending}
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm disabled:opacity-60"
              >
                {purchasePending ? 'Processing...' : 'Confirm & Pay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
