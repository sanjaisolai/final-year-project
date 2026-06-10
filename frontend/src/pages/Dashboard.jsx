import { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  Library,
  Rocket,
  BadgeCheck,
  Activity,
  PlusSquare,
  Store,
  FileText,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../context/AuthContext';
import { ensureNetwork, getContract } from '../web3/contract';
import {
  getCreationIds,
  getMyIssuedLicenses,
  getPurchasedLicenses,
} from '../services/api';
import StatCard from '../components/dashboard/StatCard';
import ActivityList from '../components/dashboard/ActivityList';
import CreationCard from '../components/dashboard/CreationCard';
import ListingCard from '../components/dashboard/ListingCard';

function toTimestamp(value) {
  if (!value) return 0;
  if (typeof value === 'number') {
    return value > 10_000_000_000 ? value : value * 1000;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDate(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function getNumberFromListing(listing, keys) {
  for (const key of keys) {
    const value = Number(listing?.[key]);
    if (!Number.isNaN(value) && value > 0) return value;
  }
  return 0;
}

export default function Dashboard() {
  const { user } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [creations, setCreations] = useState([]);
  const [issuedListings, setIssuedListings] = useState([]);
  const [purchasedLicenses, setPurchasedLicenses] = useState([]);
  const [creationMap, setCreationMap] = useState({});

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      if (!user?.aadhaar) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      setNotice('');

      try {
        const [creationIdsResponse, issuedResponse, purchasedResponse] = await Promise.all([
          getCreationIds({ aadhaar: user.aadhaar }),
          getMyIssuedLicenses({ aadhaar: user.aadhaar }),
          getPurchasedLicenses({ aadhaar: user.aadhaar }),
        ]);

        const creationIds = (creationIdsResponse?.creation_ids || []).map(String);
        const issued = issuedResponse?.listings || [];
        const purchased = purchasedResponse?.licenses || [];

        const linkedIds = new Set([
          ...creationIds,
          ...purchased.map((license) => String(license.blockchain_id)).filter(Boolean),
        ]);

        let detailsMap = {};
        if (linkedIds.size > 0) {
          try {
            await ensureNetwork();
            const contract = await getContract();
            const results = await Promise.allSettled(
              Array.from(linkedIds).map(async (id) => {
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

            detailsMap = results
              .filter((entry) => entry.status === 'fulfilled')
              .map((entry) => entry.value)
              .reduce((acc, entry) => {
                acc[entry.id] = entry;
                return acc;
              }, {});
          } catch (err) {
            if (active) setNotice('Blockchain metadata is temporarily unavailable.');
          }
        }

        const ownedCreations = creationIds.map((id) => {
          const data = detailsMap[id];
          return (
            data || {
              id,
              creationName: `Creation #${id}`,
              creationDetails: '',
              ipfsHash: '',
              timestamp: 0,
            }
          );
        });

        if (!active) return;
        setCreations(ownedCreations);
        setIssuedListings(issued);
        setPurchasedLicenses(purchased);
        setCreationMap(detailsMap);
      } catch (err) {
        if (!active) return;
        if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
          setError('Unable to connect to backend. Please make sure FastAPI is running.');
        } else {
          setError(err?.message || 'Failed to load dashboard data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [user?.aadhaar]);

  const listingByCreationId = useMemo(() => {
    return issuedListings.reduce((acc, listing) => {
      if (listing?.blockchain_id) {
        acc[String(listing.blockchain_id)] = listing;
      }
      return acc;
    }, {});
  }, [issuedListings]);

  const stats = useMemo(() => {
    const activeListings = issuedListings.filter((listing) => listing?.is_active).length;
    const soldCount = issuedListings.reduce(
      (sum, listing) => sum + getNumberFromListing(listing, ['sold_count', 'sold', 'purchases', 'total_purchases']),
      0
    );
    return [
      {
        label: 'Total Creations',
        value: String(creations.length),
        icon: Library,
        accent: 'text-violet-300',
        bg: 'bg-violet-500/10',
        hint: 'NFTs registered on-chain',
      },
      {
        label: 'Active Listings',
        value: String(activeListings),
        icon: BadgeCheck,
        accent: 'text-emerald-300',
        bg: 'bg-emerald-500/10',
        hint: 'Live in marketplace',
      },
      {
        label: 'Licenses Sold',
        value: String(soldCount),
        icon: Activity,
        accent: 'text-sky-300',
        bg: 'bg-sky-500/10',
        hint: 'Across all listings',
      },
      {
        label: 'Licenses Purchased',
        value: String(purchasedLicenses.length),
        icon: ShoppingBag,
        accent: 'text-amber-300',
        bg: 'bg-amber-500/10',
        hint: 'Owned access rights',
      },
    ];
  }, [creations.length, issuedListings, purchasedLicenses]);

  const recentActivity = useMemo(() => {
    const activityItems = [];
    creations.slice(0, 6).forEach((creation) => {
      activityItems.push({
        id: `creation-${creation.id}`,
        type: 'creation',
        title: `Created ${creation.creationName || `Creation #${creation.id}`}`,
        description: creation.creationDetails || 'On-chain creation registered.',
        timestamp: toTimestamp(creation.timestamp),
      });
    });
    issuedListings.slice(0, 6).forEach((listing) => {
      const creationName =
        creationMap[String(listing.blockchain_id)]?.creationName ||
        `Creation #${listing.blockchain_id}`;
      activityItems.push({
        id: `listing-${listing.id}`,
        type: 'listing',
        title: `Listed ${creationName}`,
        description: `License type: ${listing.license_type || 'custom'}`,
        timestamp: toTimestamp(listing.created_at || listing.updated_at),
      });
    });
    purchasedLicenses.slice(0, 6).forEach((license) => {
      const creationName =
        creationMap[String(license.blockchain_id)]?.creationName ||
        `Creation #${license.blockchain_id}`;
      activityItems.push({
        id: `purchase-${license.id || license.blockchain_id}`,
        type: 'purchase',
        title: `Purchased ${creationName}`,
        description: `License type: ${license.license_type || 'standard'}`,
        timestamp: toTimestamp(license.purchased_at || license.created_at),
      });
    });

    return activityItems
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 6)
      .map((item) => ({
        ...item,
        timeLabel: formatDate(item.timestamp),
      }));
  }, [creations, issuedListings, purchasedLicenses, creationMap]);

  const creationSnapshot = useMemo(() => creations.slice(0, 3), [creations]);
  const activeListingsSnapshot = useMemo(
    () => issuedListings.filter((listing) => listing?.is_active).slice(0, 3),
    [issuedListings]
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#0B1120] via-[#0F172A] to-[#0B1120] p-6 md:p-8">
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-violet-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute right-0 top-24 h-72 w-72 rounded-full bg-sky-500/20 blur-[140px]" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-8">
        <div className="flex flex-col gap-6 rounded-3xl border border-white/5 bg-[#0B1220]/80 p-6 shadow-[0_20px_50px_rgba(2,6,23,0.45)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Overview</p>
              <h1 className="mt-2 text-3xl font-semibold text-white">Dashboard</h1>
              <p className="mt-2 text-sm text-slate-400">
                Logged in as{' '}
                <span className="text-violet-300 font-medium">
                  {user?.name || 'User'} ({user?.aadhaar || 'N/A'})
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/add-creation"
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-[0_12px_28px_rgba(124,58,237,0.4)] transition-transform hover:-translate-y-0.5"
              >
                <PlusSquare size={16} />
                Add New Creation
              </Link>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white hover:border-emerald-500/40"
              >
                <Store size={16} />
                Go to Marketplace
              </Link>
              <Link
                to="/my-licenses"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white hover:border-sky-500/40"
              >
                <FileText size={16} />
                View My Licenses
              </Link>
            </div>
          </div>

          {notice && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              {notice}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={`loading-${idx}`}
                className="h-32 animate-pulse rounded-2xl border border-white/5 bg-white/5"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <section className="rounded-3xl border border-white/5 bg-[#0B1220]/80 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Recent Activity</h2>
                  <p className="mt-1 text-xs text-slate-400">Latest actions across your account</p>
                </div>
                <Rocket size={18} className="text-violet-300" />
              </div>
              <div className="mt-5">
                <ActivityList items={recentActivity} />
              </div>
            </section>

            <section className="rounded-3xl border border-white/5 bg-[#0B1220]/80 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">My Creations Snapshot</h2>
                  <p className="mt-1 text-xs text-slate-400">Quick view of your registered IP</p>
                </div>
                <Link
                  to="/my-creations"
                  className="text-xs font-medium text-violet-300 hover:text-violet-200"
                >
                  View all
                </Link>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {creationSnapshot.length ? (
                  creationSnapshot.map((creation) => {
                    const listing = listingByCreationId[String(creation.id)];
                    const status = listing
                      ? listing.is_active
                        ? 'Listed'
                        : 'Inactive'
                      : 'Not listed';
                    return <CreationCard key={creation.id} creation={creation} status={status} />;
                  })
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-center text-sm text-slate-400">
                    No creations yet. Start by registering your first IP asset.
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-3xl border border-white/5 bg-[#0B1220]/80 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Active Listings</h2>
                  <p className="mt-1 text-xs text-slate-400">Monitor your live offers</p>
                </div>
                <Link
                  to="/my-licenses"
                  className="text-xs font-medium text-sky-300 hover:text-sky-200"
                >
                  Manage
                </Link>
              </div>
              <div className="mt-5 space-y-4">
                {activeListingsSnapshot.length ? (
                  activeListingsSnapshot.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      creationName={
                        creationMap[String(listing.blockchain_id)]?.creationName ||
                        `Creation #${listing.blockchain_id}`
                      }
                    />
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-center text-sm text-slate-400">
                    No active listings yet. List a creation to start earning.
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-white/5 bg-[#0B1220]/80 p-6">
              <h2 className="text-lg font-semibold text-white">Quick Actions</h2>
              <p className="mt-1 text-xs text-slate-400">Jump straight to your next step</p>
              <div className="mt-5 grid gap-3">
                <Link
                  to="/add-creation"
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white hover:border-violet-500/40"
                >
                  <span>Register a new creation</span>
                  <PlusSquare size={16} className="text-violet-300" />
                </Link>
                <Link
                  to="/marketplace"
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white hover:border-emerald-500/40"
                >
                  <span>Browse marketplace listings</span>
                  <Store size={16} className="text-emerald-300" />
                </Link>
                <Link
                  to="/my-licenses"
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white hover:border-sky-500/40"
                >
                  <span>Review licenses and earnings</span>
                  <FileText size={16} className="text-sky-300" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
