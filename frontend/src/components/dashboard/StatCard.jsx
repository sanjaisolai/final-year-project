import { ArrowUpRight } from 'lucide-react';

export default function StatCard({
  icon: Icon,
  label,
  value,
  accent = 'text-slate-200',
  bg = 'bg-white/5',
  hint,
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/5 bg-[#111827]/60 p-5 shadow-[0_12px_30px_rgba(2,6,23,0.35)] transition-transform duration-300 hover:-translate-y-1">
      <div className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <div className="absolute -top-12 right-0 h-32 w-32 rounded-full bg-violet-500/10 blur-2xl" />
      </div>
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-white tracking-tight">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ${bg}`}>
          <Icon size={18} className={accent} />
        </div>
      </div>
      <div className="relative mt-4 flex items-center gap-2 text-xs text-slate-500">
        <ArrowUpRight size={14} className="text-emerald-400" />
        <span>Updated just now</span>
      </div>
    </div>
  );
}
