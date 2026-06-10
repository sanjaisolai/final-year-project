import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck, User, CreditCard, Lock, AlertCircle, CheckCircle2, Mail, Wallet } from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';
import { signup as signupRequest } from '../services/api';

const inputCls =
  'w-full bg-[#0F172A] border border-[#334155] rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors';

export default function Signup() {
  const { isAuthenticated } = useAuthContext();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [password, setPassword] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function validate() {
    if (!name.trim()) return 'Name is required.';
    if (!email.trim()) return 'Email is required.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Please enter a valid email address.';
    if (!/^\d{12}$/.test(aadhaar)) return 'Aadhaar number must be exactly 12 digits.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    if (!walletAddress) return 'Please connect your MetaMask wallet.';
    return null;
  }

  async function handleConnectWallet() {
    setError('');
    if (!window.ethereum) {
      setError('MetaMask is not installed. Please install it to continue.');
      return;
    }

    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const address = accounts?.[0] || '';
      if (!address) {
        setError('Unable to fetch wallet address from MetaMask.');
        return;
      }
      setWalletAddress(address);
    } catch (err) {
      setError(err?.message || 'Wallet connection failed.');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const formError = validate();
    if (formError) {
      setError(formError);
      return;
    }

    try {
      setLoading(true);
      await signupRequest({
        name: name.trim(),
        email: email.trim(),
        aadhaar: aadhaar.trim(),
        password,
        wallet_address: walletAddress,
      });

      setSuccess('Account created successfully. Redirecting to login...');
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1200);
    } catch (err) {
      if (err?.status === 400 && err?.message?.toLowerCase?.().includes('aadhaar')) {
        setError('An account with this Aadhaar number already exists.');
      } else if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Unable to connect to server. Please check backend status.');
      } else {
        setError(err.message || 'Signup failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-violet-600 flex items-center justify-center mb-4 shadow-lg shadow-violet-500/30">
            <ShieldCheck size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Create Account</h1>
          <p className="text-slate-400 mt-2 text-sm text-center">
            Start registering and protecting your creations
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#1E293B] border border-[#334155] rounded-2xl p-8 space-y-5"
        >
          <div>
            <label className="flex items-center gap-1.5 text-sm text-slate-300 mb-1.5">
              <User size={14} className="text-violet-400" />
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              disabled={loading}
              className={inputCls}
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm text-slate-300 mb-1.5">
              <Mail size={14} className="text-violet-400" />
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              disabled={loading}
              className={inputCls}
            />
          </div>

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
              placeholder="At least 6 characters"
              disabled={loading}
              className={inputCls}
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm text-slate-300 mb-1.5">
              <Wallet size={14} className="text-violet-400" />
              Wallet Address
            </label>

            <button
              type="button"
              onClick={handleConnectWallet}
              disabled={loading}
              className="w-full py-3 px-4 bg-[#0F172A] border border-[#334155] hover:border-violet-500 text-slate-200 rounded-xl text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {walletAddress ? 'Wallet Connected' : 'Connect MetaMask'}
            </button>

            <p className="text-xs text-slate-500 mt-2 break-all">
              {walletAddress || 'No wallet connected yet.'}
            </p>
          </div>

          {success && (
            <p className="flex items-start gap-2 text-emerald-400 text-sm bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              {success}
            </p>
          )}

          {error && (
            <p className="flex items-start gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-6 bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors"
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>

          <p className="text-sm text-center text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-violet-400 hover:text-violet-300 font-medium">
              Login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
