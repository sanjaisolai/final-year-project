import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, CreditCard, Lock, AlertCircle } from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';

const inputCls =
  'w-full bg-[#0F172A] border border-[#334155] rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors';

export default function Login() {
  const { login, isAuthenticated } = useAuthContext();
  const location = useLocation();
  const navigate = useNavigate();

  const [aadhaar, setAadhaar] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    const redirectTo = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!/^\d{12}$/.test(aadhaar)) {
      setError('Aadhaar number must be exactly 12 digits.');
      return;
    }

    if (!password) {
      setError('Password is required.');
      return;
    }

    try {
      setLoading(true);
      await login(aadhaar, password);
      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err?.status === 401 || err?.status === 404) {
        setError('Invalid Aadhaar number or password.');
      } else if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to server. Please check backend status.');
      } else {
        setError(err.message || 'Login failed.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-violet-600 flex items-center justify-center mb-4 shadow-lg shadow-violet-500/30">
            <ShieldCheck size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">IP Registry</h1>
          <p className="text-slate-400 mt-2 text-sm text-center">
            Login to continue to your creator dashboard
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#1E293B] border border-[#334155] rounded-2xl p-8 space-y-5"
        >
          <h2 className="text-xl font-semibold text-white mb-1">Welcome Back</h2>
          <p className="text-slate-400 text-sm">Use your Aadhaar number and password to login.</p>

          <div>
            <label className="flex items-center gap-1.5 text-sm text-slate-300 mb-1.5">
              <CreditCard size={14} className="text-violet-400" />
              Aadhaar Number
            </label>
            <input
              type="text"
              value={aadhaar}
              onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
              placeholder="12-digit Aadhaar"
              inputMode="numeric"
              maxLength={12}
              disabled={loading}
              className={inputCls}
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm text-slate-300 mb-1.5">
              <Lock size={14} className="text-violet-400" />
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              disabled={loading}
              className={inputCls}
            />
          </div>

          {error && (
            <p className="flex items-start gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors duration-150"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>

          <p className="text-sm text-center text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="text-violet-400 hover:text-violet-300 font-medium">
              Sign up
            </Link>
          </p>
        </form>

        
      </div>
    </div>
  );
}
