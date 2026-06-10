import { Link } from 'react-router-dom';
import { Pencil, PauseCircle } from 'lucide-react';

export default function ListingCard({ listing, creationName }) {
  const isActive = Boolean(listing?.is_active);
  const statusStyles = isActive
    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
    : 'bg-slate-500/10 text-slate-300 border-slate-500/20';

  return (
    <div className="rounded-2xl border border-white/5 bg-[#0B1220]/80 p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-slate-400">Active Listing</p>
          <h3 className="mt-1 text-base font-semibold text-white">
            {creationName || `Creation #${listing.blockchain_id}`}
          </h3>
        </div>
        <span className={`rounded-full border px-2 py-1 text-[11px] ${statusStyles}`}>
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-3 text-xs text-slate-400">
        <span className="rounded-lg border border-white/10 px-2 py-1 text-white">
          {listing.license_type || 'custom'}
        </span>
        <span className="text-slate-300">
          {listing.price_eth ? `${listing.price_eth} ETH` : `${listing.price_inr ?? '--'} INR`}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Link
          to="/my-licenses"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white hover:border-sky-500/40 hover:text-sky-200"
        >
          <Pencil size={13} />
          Edit
        </Link>
        <Link
          to="/my-licenses"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white hover:border-amber-500/40 hover:text-amber-200"
        >
          <PauseCircle size={13} />
          Deactivate
        </Link>
      </div>
    </div>
  );
}
