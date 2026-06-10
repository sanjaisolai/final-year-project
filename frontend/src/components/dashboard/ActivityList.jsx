import {
  PlusCircle,
  ShoppingBag,
  FileText,
  BadgeCheck,
  Clock,
} from 'lucide-react';

const typeConfig = {
  creation: {
    icon: PlusCircle,
    color: 'text-violet-300',
    bg: 'bg-violet-500/10',
  },
  purchase: {
    icon: ShoppingBag,
    color: 'text-emerald-300',
    bg: 'bg-emerald-500/10',
  },
  listing: {
    icon: FileText,
    color: 'text-sky-300',
    bg: 'bg-sky-500/10',
  },
  status: {
    icon: BadgeCheck,
    color: 'text-amber-300',
    bg: 'bg-amber-500/10',
  },
};

export default function ActivityList({ items }) {
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-[#0B1220]/80 p-6 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/5">
          <Clock size={18} className="text-slate-400" />
        </div>
        <p className="text-sm text-slate-300">No recent activity yet.</p>
        <p className="mt-1 text-xs text-slate-500">New actions will show up here as you list and buy licenses.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const config = typeConfig[item.type] || typeConfig.status;
        const Icon = config.icon;
        return (
          <div
            key={item.id}
            className="flex items-start gap-3 rounded-2xl border border-white/5 bg-[#0B1220]/80 p-4"
          >
            <div className={`mt-0.5 rounded-xl p-2 ${config.bg}`}>
              <Icon size={16} className={config.color} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{item.title}</p>
              <p className="mt-1 text-xs text-slate-400">{item.description}</p>
            </div>
            <span className="text-[11px] text-slate-500">{item.timeLabel}</span>
          </div>
        );
      })}
    </div>
  );
}
