import { Settings as SettingsIcon, Wallet, Globe, Bell, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../context/AuthContext';
import { NETWORK } from '../web3/config';

export default function Settings() {
  const { user, logout } = useAuthContext();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const identity = user
    ? `${user.name} (${user.aadhaar})`
    : 'Not logged in';

  return (
    <div className="p-6 md:p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
          <SettingsIcon size={28} className="text-slate-400" />
          Settings
        </h1>
        <p className="text-slate-400 text-sm mt-1">Account and network configuration</p>
      </div>

      <div className="space-y-4">
        {/* Wallet */}
        <section className="bg-[#1E293B] border border-[#334155] rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Wallet size={16} className="text-violet-400" />
            <h2 className="text-white font-medium text-sm">User</h2>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 mb-0.5">Signed-in account</p>
              <p className="text-slate-200 font-mono text-sm">{identity}</p>
            </div>
            {user ? (
              <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded-full">
                Logged In
              </span>
            ) : (
              <span className="text-xs bg-slate-500/10 text-slate-400 border border-slate-500/20 px-2 py-1 rounded-full">
                Logged Out
              </span>
            )}
          </div>
        </section>

        {/* Network */}
        <section className="bg-[#1E293B] border border-[#334155] rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Globe size={16} className="text-blue-400" />
            <h2 className="text-white font-medium text-sm">Network</h2>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 mb-0.5">Active network</p>
              <p className="text-slate-200 text-sm">{NETWORK.name}</p>
            </div>
            <span className="text-xs text-slate-400 font-mono">chainId: {NETWORK.chainId}</span>
          </div>
        </section>

        {/* Notifications placeholder */}
        <section className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 opacity-50 cursor-not-allowed">
          <div className="flex items-center gap-2 mb-2">
            <Bell size={16} className="text-slate-400" />
            <h2 className="text-white font-medium text-sm">Notifications</h2>
            <span className="ml-auto text-xs bg-violet-500/10 text-violet-400 border border-violet-500/20 px-2 py-0.5 rounded-full">Coming soon</span>
          </div>
          <p className="text-slate-500 text-xs">Email and on-chain event notifications</p>
        </section>

        {/* Disconnect */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-3 px-6 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-sm font-medium rounded-xl transition-colors"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </div>
  );
}
