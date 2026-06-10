import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  FolderOpen,
  FileText,
  PlusSquare,
  Settings,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard'    },
  { to: '/marketplace',  icon: Store,           label: 'Marketplace'  },
  { to: '/my-creations', icon: FolderOpen,      label: 'My Creations' },
  { to: '/my-licenses',  icon: FileText,        label: 'My Licenses'  },
  { to: '/add-creation', icon: PlusSquare,      label: 'Add Creation' },
  { to: '/settings',     icon: Settings,        label: 'Settings'     },
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed top-4 left-4 z-50 md:hidden bg-surface p-2 rounded-lg text-slate-300 hover:text-white"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full w-64 z-40
          bg-[#1E293B] border-r border-[#334155]
          flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${open ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 md:static md:flex
        `}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#334155]">
          <div className="w-9 h-9 rounded-lg bg-violet-600 flex items-center justify-center">
            <ShieldCheck size={20} className="text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-none">IP Registry</p>
            <p className="text-slate-400 text-xs mt-0.5">NFT Platform</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-hide">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150
                ${isActive
                  ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30'
                  : 'text-slate-400 hover:bg-[#334155] hover:text-slate-200'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-[#334155]">
          <p className="text-xs text-slate-500 text-center">Sepolia Testnet</p>
        </div>
      </aside>
    </>
  );
}
