import { useEffect, useMemo, useState } from 'react';
import { FileText, Tag, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ensureNetwork, getContract } from '../web3/contract';
import { useAuthContext } from '../context/AuthContext';
import {
  activateListing,
  createLicenseListing,
  deactivateListing,
  getCreationIds,
  getMyIssuedLicenses,
  getPurchasedLicenses,
  updateListing,
} from '../services/api';

export default function MyLicenses() {
  const { user } = useAuthContext();

  const [activeTab, setActiveTab] = useState('issued');

  const [creations, setCreations] = useState([]);
  const [issuedListings, setIssuedListings] = useState([]);
  const [purchasedLicenses, setPurchasedLicenses] = useState([]);
  const [loadingCreations, setLoadingCreations] = useState(false);
  const [loadingListings, setLoadingListings] = useState(false);
  const [loadingPurchased, setLoadingPurchased] = useState(false);

  const [selectedCreation, setSelectedCreation] = useState(null);
  const [licenseType, setLicenseType] = useState('monthly');
  const [priceInr, setPriceInr] = useState('');
  const [priceEthPreview, setPriceEthPreview] = useState('');
  const [pricePreviewLoading, setPricePreviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [editLicenseType, setEditLicenseType] = useState('monthly');
  const [editPriceInr, setEditPriceInr] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState(null);
  const [activatingId, setActivatingId] = useState(null);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const canShowIssued = activeTab === 'issued';

  useEffect(() => {
    const amount = Number(priceInr);
    if (!priceInr || Number.isNaN(amount) || amount <= 0) {
      setPriceEthPreview('');
      setPricePreviewLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setPricePreviewLoading(true);
        const response = await fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=inr'
        );
        const data = await response.json();
        const inrPerEth = Number(data?.ethereum?.inr);

        if (!inrPerEth || Number.isNaN(inrPerEth)) {
          setPriceEthPreview('');
          return;
        }

        const ethValue = amount / inrPerEth;
        setPriceEthPreview(ethValue.toFixed(9));
      } catch {
        setPriceEthPreview('');
      } finally {
        setPricePreviewLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [priceInr]);

  async function loadCreations() {
    if (!user?.aadhaar) return;
    setLoadingCreations(true);
    setError('');

    try {
      const { creation_ids: creationIds = [] } = await getCreationIds({ aadhaar: user.aadhaar });

      if (!creationIds.length) {
        setCreations([]);
        return;
      }

      await ensureNetwork();
      const contract = await getContract();

      const all = await Promise.allSettled(
        creationIds.map(async (id) => {
          const creation = await contract.getCreation(id);
          return {
            id: String(id),
            creationName: creation.creationName,
            creationDetails: creation.creationDetails,
            ipfsHash: creation.ipfsHash,
          };
        })
      );

      const data = all
        .filter((entry) => entry.status === 'fulfilled')
        .map((entry) => entry.value);

      setCreations(data);
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to backend. Please ensure FastAPI is running.');
      } else {
        setError(err?.message || 'Failed to load your creations.');
      }
    } finally {
      setLoadingCreations(false);
    }
  }

  async function loadIssuedListings() {
    if (!user?.aadhaar) return;
    setLoadingListings(true);
    setError('');

    try {
      const response = await getMyIssuedLicenses({ aadhaar: user.aadhaar });
      setIssuedListings(response.listings || []);
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to backend. Please ensure FastAPI is running.');
      } else {
        setError(err?.message || 'Failed to load issued listings.');
      }
    } finally {
      setLoadingListings(false);
    }
  }

  async function loadPurchasedLicenses() {
    if (!user?.aadhaar) return;
    setLoadingPurchased(true);

    try {
      const response = await getPurchasedLicenses({ aadhaar: user.aadhaar });
      const licenses = response.licenses || [];

      if (!licenses.length) {
        setPurchasedLicenses([]);
        return;
      }

      setPurchasedLicenses(
        licenses.map((license) => ({
          ...license,
          creationName: '',
          creationDetails: '',
          ipfsHash: '',
        }))
      );

      let contract;
      try {
        await ensureNetwork();
        contract = await getContract();
      } catch {
        setError('Purchased licenses loaded, but blockchain metadata is unavailable.');
        return;
      }

      const merged = await Promise.allSettled(
        licenses.map(async (license) => {
          const creation = await contract.getCreation(license.blockchain_id);
          return {
            ...license,
            creationName: creation.creationName || '',
            creationDetails: creation.creationDetails || '',
            ipfsHash: creation.ipfsHash || '',
          };
        })
      );

      const data = merged.map((entry, idx) => {
        if (entry.status === 'fulfilled') {
          return entry.value;
        }

        return {
          ...licenses[idx],
          creationName: '',
          creationDetails: '',
          ipfsHash: '',
        };
      });

      setPurchasedLicenses(data);
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to backend. Please ensure FastAPI is running.');
      } else {
        setError(err?.message || 'Failed to load purchased licenses.');
      }
    } finally {
      setLoadingPurchased(false);
    }
  }

  useEffect(() => {
    if (!user?.aadhaar) return;
    loadCreations();
    loadIssuedListings();
    loadPurchasedLicenses();
  }, [user?.aadhaar]);

  const durationDays = useMemo(() => {
    if (licenseType === 'monthly') return 30;
    if (licenseType === 'yearly') return 365;
    return null;
  }, [licenseType]);

  async function handleCreateListing(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedCreation) {
      setError('Please select a creation to list.');
      return;
    }

    if (!priceInr || Number(priceInr) <= 0) {
      setError('Please enter a valid price in INR.');
      return;
    }

    try {
      setSubmitting(true);

      await createLicenseListing({
        aadhaar: user.aadhaar,
        blockchain_id: String(selectedCreation.id),
        license_type: licenseType,
        price_inr: Number(priceInr),
        duration_days: durationDays,
      });

      setSuccess('License listing created successfully.');
      setPriceInr('');
      setPriceEthPreview('');
      setSelectedCreation(null);
      await loadIssuedListings();
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to backend. Please ensure FastAPI is running.');
      } else {
        setError(err?.message || 'Failed to create license listing.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function openEditModal(listing) {
    if (!listing?.is_active) return;
    setEditingListing(listing);
    setEditLicenseType(listing.license_type || 'monthly');
    setEditPriceInr(
      listing.price_inr !== null && listing.price_inr !== undefined
        ? String(listing.price_inr)
        : ''
    );
    setError('');
    setSuccess('');
  }

  function closeEditModal() {
    setEditingListing(null);
  }

  async function handleSaveListingEdit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!editingListing) return;

    if (!editPriceInr || Number(editPriceInr) <= 0) {
      setError('Please enter a valid INR price.');
      return;
    }

    const editDurationDays =
      editLicenseType === 'monthly' ? 30 : editLicenseType === 'yearly' ? 365 : null;

    try {
      setEditSubmitting(true);
      await updateListing({
        listing_id: editingListing.id,
        aadhaar: user.aadhaar,
        price_inr: Number(editPriceInr),
        license_type: editLicenseType,
        duration_days: editDurationDays,
      });

      setSuccess('Listing updated successfully.');
      closeEditModal();
      await loadIssuedListings();
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to backend. Please ensure FastAPI is running.');
      } else {
        setError(err?.message || 'Failed to update listing.');
      }
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDeactivateListing(listing) {
    if (!listing?.is_active) return;

    const confirmed = window.confirm(
      `Deactivate listing #${listing.id}? It will be marked inactive and removed from active marketplace usage.`
    );
    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      setDeactivatingId(listing.id);
      await deactivateListing({
        listing_id: listing.id,
        aadhaar: user.aadhaar,
      });
      setSuccess('Listing deactivated successfully.');
      await loadIssuedListings();
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to backend. Please ensure FastAPI is running.');
      } else {
        setError(err?.message || 'Failed to deactivate listing.');
      }
    } finally {
      setDeactivatingId(null);
    }
  }

  async function handleActivateListing(listing) {
    if (listing?.is_active) return;

    setError('');
    setSuccess('');

    try {
      setActivatingId(listing.id);
      await activateListing({
        listing_id: listing.id,
        aadhaar: user.aadhaar,
      });
      setSuccess('Listing activated successfully.');
      await loadIssuedListings();
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to backend. Please ensure FastAPI is running.');
      } else {
        setError(err?.message || 'Failed to activate listing.');
      }
    } finally {
      setActivatingId(null);
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
          <FileText size={28} className="text-blue-400" />
          My Licenses
        </h1>
        <p className="text-slate-400 text-sm mt-1">Licenses you've purchased or issued</p>
      </div>

      {/* Tabs placeholder */}
      <div className="flex gap-2 mb-6">
        {['Purchased', 'Issued'].map((tab) => {
          const normalized = tab.toLowerCase();
          const isActive = activeTab === normalized;
          return (
          <button
            key={tab}
            onClick={() => setActiveTab(normalized)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              isActive
                ? 'bg-violet-600/20 text-violet-300 border-violet-500/50'
                : 'border-[#334155] text-slate-400 hover:text-white hover:border-violet-500'
            }`}
          >
            {tab}
          </button>
          );
        })}
      </div>

      {activeTab === 'purchased' && (
        <section className="bg-[#1E293B] border border-[#334155] rounded-2xl p-6">
          <h2 className="text-white font-semibold text-lg mb-4">Purchased Licenses</h2>

          {loadingPurchased ? (
            <div className="flex items-center gap-2 text-slate-300">
              <Loader2 size={16} className="animate-spin text-violet-400" />
              Loading purchased licenses...
            </div>
          ) : purchasedLicenses.length === 0 ? (
            <div className="bg-[#0F172A] border border-dashed border-[#334155] rounded-2xl p-12 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-4">
                <FileText size={28} className="text-blue-400" />
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">No purchased licenses yet</h3>
              <p className="text-slate-400 text-sm mb-6 max-w-sm">
                Explore marketplace listings and buy licenses to see them here.
              </p>
              <Link
                to="/marketplace"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
              >
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {purchasedLicenses.map((license) => (
                <article
                  key={license.id}
                  className="bg-[#0F172A] border border-[#334155] rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="text-white font-semibold text-lg leading-tight line-clamp-2">
                      {license.creationName || `Creation #${license.blockchain_id}`}
                    </h3>
                    <span className="text-[11px] px-2 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                      License #{license.id}
                    </span>
                  </div>

                  <p className="text-slate-400 text-sm line-clamp-3 min-h-[60px] mb-3">
                    {license.creationDetails || 'Creation description unavailable from blockchain metadata.'}
                  </p>

                  <div className="space-y-1.5 text-sm">
                    <p className="text-slate-200">
                      <span className="text-slate-400">License Type:</span> {license.license_type}
                    </p>
                    <p className="text-slate-200">
                      <span className="text-slate-400">Start Date:</span>{' '}
                      {license.start_date ? new Date(license.start_date).toLocaleString() : '-'}
                    </p>
                    <p className="text-slate-200">
                      <span className="text-slate-400">End Date:</span>{' '}
                      {license.end_date ? new Date(license.end_date).toLocaleString() : 'Permanent'}
                    </p>
                    <p className="text-slate-200">
                      <span className="text-slate-400">Price:</span> {Number(license.price_eth).toFixed(8)} ETH
                    </p>
                    <p className="text-slate-500 text-xs break-all">
                      Tx: {license.transaction_hash}
                    </p>
                  </div>

                  <div className="mt-4">
                    <a
                      href={license.ipfsHash ? `http://localhost:8080/ipfs/${license.ipfsHash}` : '#'}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => {
                        if (!license.ipfsHash) e.preventDefault();
                      }}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors ${
                        license.ipfsHash
                          ? 'border-violet-500/40 text-violet-300 hover:bg-violet-500/10'
                          : 'border-[#334155] text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <FileText size={15} />
                      View File
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {canShowIssued && (
        <div className="space-y-6">
          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/25 rounded-xl px-4 py-3">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-3">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-emerald-400 text-sm">{success}</p>
            </div>
          )}

          <section className="bg-[#1E293B] border border-[#334155] rounded-2xl p-6">
            <h2 className="text-white font-semibold text-lg mb-4">Your On-Chain Creations</h2>

            {loadingCreations ? (
              <div className="flex items-center gap-2 text-slate-300">
                <Loader2 size={16} className="animate-spin text-violet-400" />
                Loading creations...
              </div>
            ) : creations.length === 0 ? (
              <p className="text-slate-400 text-sm">No creations available. Register a creation first.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {creations.map((creation) => (
                  <article
                    key={creation.id}
                    className="border border-[#334155] rounded-xl p-4 bg-[#0F172A]"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <p className="text-white font-medium">{creation.creationName || `Creation #${creation.id}`}</p>
                      <span className="text-xs px-2 py-1 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20">
                        ID {creation.id}
                      </span>
                    </div>
                    <p className="text-slate-400 text-sm line-clamp-2 mb-4">
                      {creation.creationDetails || 'No details available'}
                    </p>
                    <button
                      onClick={() => setSelectedCreation(creation)}
                      className="w-full px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm"
                    >
                      List for License
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {selectedCreation && (
            <section className="bg-[#1E293B] border border-violet-500/30 rounded-2xl p-6">
              <h3 className="text-white font-semibold mb-1">List Creation #{selectedCreation.id}</h3>
              <p className="text-slate-400 text-sm mb-4">{selectedCreation.creationName}</p>

              <form onSubmit={handleCreateListing} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-slate-300 block mb-1">License Type</label>
                  <select
                    value={licenseType}
                    onChange={(e) => setLicenseType(e.target.value)}
                    className="w-full bg-[#0F172A] border border-[#334155] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="permanent">Permanent</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm text-slate-300 block mb-1">Price (INR)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    className="w-full bg-[#0F172A] border border-[#334155] rounded-xl px-3 py-2 text-sm text-white"
                    placeholder="e.g. 5000"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    {pricePreviewLoading && 'Fetching live ETH rate...'}
                    {!pricePreviewLoading && priceEthPreview && `~ ${priceEthPreview} ETH (live preview)`}
                    {!pricePreviewLoading && !priceEthPreview && 'Enter INR amount to see ETH preview'}
                  </p>
                </div>

                <div className="flex items-end gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-sm"
                  >
                    {submitting ? 'Creating...' : 'Create Listing'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCreation(null)}
                    className="px-4 py-2 rounded-xl border border-[#334155] text-slate-300 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>

              <p className="text-xs text-slate-500 mt-3">
                Duration: {licenseType === 'monthly' ? '30 days' : licenseType === 'yearly' ? '365 days' : 'Permanent'}
              </p>
            </section>
          )}

          <section className="bg-[#1E293B] border border-[#334155] rounded-2xl p-6">
            <h2 className="text-white font-semibold text-lg mb-4 flex items-center gap-2">
              <Tag size={18} className="text-violet-400" />
              Issued Listings
            </h2>

            {loadingListings ? (
              <div className="flex items-center gap-2 text-slate-300">
                <Loader2 size={16} className="animate-spin text-violet-400" />
                Loading issued listings...
              </div>
            ) : issuedListings.length === 0 ? (
              <p className="text-slate-400 text-sm">No issued listings yet.</p>
            ) : (
              <div className="space-y-3">
                {issuedListings.map((listing) => (
                  <div
                    key={listing.id}
                    className={`border rounded-xl px-4 py-3 grid grid-cols-2 md:grid-cols-8 gap-3 text-sm ${
                      listing.is_active
                        ? 'bg-[#0F172A] border-[#334155]'
                        : 'bg-[#0F172A]/40 border-slate-700 opacity-75'
                    }`}
                  >
                    <div>
                      <p className="text-xs text-slate-500">Blockchain ID</p>
                      <p className="text-slate-200">{listing.blockchain_id}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">License Type</p>
                      <p className="text-slate-200 capitalize">{listing.license_type}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Price</p>
                      <p className="text-slate-200">{listing.price_eth} ETH</p>
                      <p className="text-slate-400 text-xs">INR {listing.price_inr ?? '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Duration</p>
                      <p className="text-slate-200">
                        {listing.duration_days === null ? 'Permanent' : `${listing.duration_days} days`}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Status</p>
                      <p className={`${listing.is_active ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {listing.is_active ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Created</p>
                      <p className="text-slate-200">{new Date(listing.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="col-span-2 md:col-span-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(listing)}
                        disabled={!listing.is_active}
                        className="px-3 py-1.5 rounded-lg border border-violet-500/40 text-violet-300 text-xs hover:bg-violet-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeactivateListing(listing)}
                        disabled={!listing.is_active || deactivatingId === listing.id}
                        className="px-3 py-1.5 rounded-lg border border-red-500/40 text-red-300 text-xs hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deactivatingId === listing.id ? 'Deactivating...' : 'Deactivate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleActivateListing(listing)}
                        disabled={listing.is_active || activatingId === listing.id}
                        className="px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-300 text-xs hover:bg-emerald-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {activatingId === listing.id ? 'Activating...' : 'Activate'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {editingListing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#1E293B] border border-[#334155] rounded-2xl p-6">
            <h3 className="text-white font-semibold text-lg mb-1">Edit Listing #{editingListing.id}</h3>
            <p className="text-slate-400 text-sm mb-5">
              Update pricing and license type for blockchain ID {editingListing.blockchain_id}.
            </p>

            <form onSubmit={handleSaveListingEdit} className="space-y-4">
              <div>
                <label className="text-sm text-slate-300 block mb-1">License Type</label>
                <select
                  value={editLicenseType}
                  onChange={(e) => setEditLicenseType(e.target.value)}
                  className="w-full bg-[#0F172A] border border-[#334155] rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                  <option value="permanent">Permanent</option>
                </select>
              </div>

              <div>
                <label className="text-sm text-slate-300 block mb-1">Price (INR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editPriceInr}
                  onChange={(e) => setEditPriceInr(e.target.value)}
                  className="w-full bg-[#0F172A] border border-[#334155] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={editSubmitting}
                  className="px-4 py-2 rounded-xl border border-[#334155] text-slate-300 text-sm disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm disabled:opacity-60"
                >
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
