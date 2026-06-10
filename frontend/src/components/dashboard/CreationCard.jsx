import { Link } from 'react-router-dom';
import { ExternalLink, Sparkles, PencilLine } from 'lucide-react';

export default function CreationCard({ creation, status }) {
  const isListed = status === 'Listed';
  const badgeStyles = isListed
    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
    : status === 'Inactive'
    ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
    : 'bg-slate-500/10 text-slate-300 border-slate-500/20';

  return (
    <div className="rounded-2xl border border-white/5 bg-[#0B1220]/80 p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-slate-400">Creation</p>
          <h3 className="mt-1 text-base font-semibold text-white">
            {creation.creationName || `Creation #${creation.id}`}
          </h3>
        </div>
        <span className={`rounded-full border px-2 py-1 text-[11px] ${badgeStyles}`}>
          {status}
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-400 line-clamp-2 min-h-[32px]">
        {creation.creationDetails || 'No description provided yet.'}
      </p>
      <div className="mt-4 flex items-center gap-2">
        <Link
          to="/my-creations"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white hover:border-violet-500/40 hover:text-violet-200"
        >
          <ExternalLink size={13} />
          View
        </Link>
        <Link
          to="/my-licenses"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white hover:border-sky-500/40 hover:text-sky-200"
        >
          {isListed ? <PencilLine size={13} /> : <Sparkles size={13} />}
          {isListed ? 'Edit' : 'List'}
        </Link>
      </div>
    </div>
  );
}
