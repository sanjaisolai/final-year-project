import { useEffect, useRef, useState } from 'react';
import {
  PlusSquare, User, CreditCard, Tag, FileText,
  Upload, CheckCircle2, Loader2, AlertCircle, ExternalLink,
} from 'lucide-react';
import { uploadToIPFS } from '../web3/ipfs';
import { getContract, ensureNetwork } from '../web3/contract';
import { addCreationId } from '../services/api';
import { useAuthContext } from '../context/AuthContext';

// ─── Step indicator ─────────────────────────────────────────────────────────

const STEPS = ['Fill Details', 'Upload to IPFS', 'Confirm on Chain', 'Done'];

function StepBar({ current }) {
  return (
    <ol className="flex items-center gap-0 mb-8">
      {STEPS.map((label, i) => {
        const done    = i < current;
        const active  = i === current;
        return (
          <li key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                done   ? 'bg-violet-600 text-white' :
                active ? 'bg-violet-600/30 text-violet-300 ring-2 ring-violet-500' :
                         'bg-[#334155] text-slate-500'
              }`}>
                {done ? <CheckCircle2 size={16} /> : i + 1}
              </div>
              <span className={`text-[10px] whitespace-nowrap ${active ? 'text-violet-300' : done ? 'text-slate-300' : 'text-slate-500'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-px mx-2 mb-4 ${done ? 'bg-violet-600' : 'bg-[#334155]'}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ─── Field wrapper ───────────────────────────────────────────────────────────

function Field({ icon: Icon, label, children }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-300 mb-1.5">
        <Icon size={14} className="text-violet-400" />
        {label}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  'w-full bg-[#0F172A] border border-[#334155] rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

// ─── Main page ───────────────────────────────────────────────────────────────

export default function AddCreation() {
  const { user } = useAuthContext();

  const [userName,       setUserName]       = useState('');
  const [aadhaarNumber,  setAadhaarNumber]  = useState('');
  const [creationName,   setCreationName]   = useState('');
  const [creationDetails,setCreationDetails]= useState('');
  const [file,           setFile]           = useState(null);

  const [step,    setStep]    = useState(0);   // 0-3
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [txHash,  setTxHash]  = useState('');
  const [cid,     setCid]     = useState('');
  const [creationId, setCreationId] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    setUserName((prev) => prev || user.name || '');
    setAadhaarNumber((prev) => prev || user.aadhaar || '');
  }, [user]);

  function extractCreationId(contract, receipt) {
    for (const log of receipt.logs || []) {
      try {
        const parsed = contract.interface.parseLog(log);
        if (parsed?.name === 'CreationAdded' && parsed?.args?.creationId !== undefined) {
          return parsed.args.creationId.toString();
        }
      } catch {
        // Ignore logs that do not belong to this contract event.
      }
    }
    return null;
  }

  function handleFileChange(e) {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    setError('');
  }

  function handleDrop(e) {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0] ?? null;
    setFile(dropped);
    setError('');
  }

  // ── Validation ──────────────────────────────────────────────────────────────

  function validate() {
    if (!userName.trim())        return 'User name is required.';
    if (!aadhaarNumber.trim())   return 'Aadhaar number is required.';
    if (!/^\d{12}$/.test(aadhaarNumber.trim()))
      return 'Aadhaar number must be exactly 12 digits.';
    if (!creationName.trim())    return 'Creation name is required.';
    if (!creationDetails.trim()) return 'Creation details are required.';
    if (!file)                   return 'Please select a file to upload.';
    return null;
  }

  // ── Submit ──────────────────────────────────────────────────────────────────

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    setLoading(true);

    try {
      // Step 1 → 2 — Upload file to IPFS
      setStep(1);
      const ipfsCid = await uploadToIPFS(file);
      setCid(ipfsCid);

      // Step 2 → 3 — Send transaction
      setStep(2);
      await ensureNetwork();
      const contract = await getContract();
      const tx = await contract.addCreation(
        userName.trim(),
        aadhaarNumber.trim(),
        creationName.trim(),
        creationDetails.trim(),
        ipfsCid,
      );
      const receipt = await tx.wait();
      setTxHash(tx.hash);

      let resolvedCreationId = extractCreationId(contract, receipt);
      if (!resolvedCreationId) {
        const count = await contract.getCreationsCount();
        const countBigInt = BigInt(count.toString());
        resolvedCreationId = countBigInt > 0n
          ? (countBigInt - 1n).toString()
          : countBigInt.toString();
      }
      setCreationId(resolvedCreationId);

      await addCreationId({
        aadhaar: aadhaarNumber.trim(),
        creationId: resolvedCreationId,
      });

      // Step 3 → Done
      setStep(3);
    } catch (err) {
      console.error(err);
      if (err?.message?.toLowerCase?.().includes('failed to fetch')) {
        setError('Could not reach backend server to save creation ID.');
      } else {
        setError(err?.reason || err?.message || 'Transaction failed. Please try again.');
      }
      // Reset to fill-details step so the user can retry
      setStep(0);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setUserName(''); setAadhaarNumber('');
    setCreationName(''); setCreationDetails('');
    setFile(null); setStep(0);
    setError(''); setTxHash(''); setCid(''); setCreationId('');
  }

  const disabled = loading || step === 3;

  // ── Success screen ──────────────────────────────────────────────────────────

  if (step === 3) {
    return (
      <div className="p-6 md:p-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <PlusSquare size={28} className="text-violet-400" />
            Register Creation
          </h1>
        </div>
        <StepBar current={3} />

        <div className="bg-[#1E293B] border border-emerald-500/30 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} className="text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Creation Registered!</h2>
          <p className="text-slate-400 text-sm mb-6">
            Your intellectual property has been minted on-chain and stored on IPFS.
          </p>

          <div className="space-y-3 text-left mb-8">
            <div className="bg-[#0F172A] border border-[#334155] rounded-xl px-4 py-3">
              <p className="text-xs text-slate-500 mb-0.5">IPFS CID</p>
              <p className="text-slate-200 font-mono text-sm break-all">{cid}</p>
            </div>
            <div className="bg-[#0F172A] border border-[#334155] rounded-xl px-4 py-3">
              <p className="text-xs text-slate-500 mb-0.5">Transaction Hash</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-slate-200 font-mono text-sm break-all">{txHash}</p>
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-violet-400 hover:text-violet-300 transition-colors"
                >
                  <ExternalLink size={16} />
                </a>
              </div>
            </div>
            <div className="bg-[#0F172A] border border-[#334155] rounded-xl px-4 py-3">
              <p className="text-xs text-slate-500 mb-0.5">Creation ID</p>
              <p className="text-slate-200 font-mono text-sm break-all">{creationId || '-'}</p>
            </div>
          </div>

          <button
            onClick={resetForm}
            className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            Register Another Creation
          </button>
        </div>
      </div>
    );
  }

  // ── Form ────────────────────────────────────────────────────────────────────

  return (
    <div className="p-6 md:p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
          <PlusSquare size={28} className="text-violet-400" />
          Register Creation
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Mint your intellectual property as an on-chain NFT
        </p>
      </div>

      <StepBar current={step} />

      <form onSubmit={handleSubmit} noValidate>
        <div className="bg-[#1E293B] border border-[#334155] rounded-2xl p-6 md:p-8 space-y-6">

          {/* User Name */}
          <Field icon={User} label="User Name">
            <input
              type="text"
              value={userName}
              onChange={e => setUserName(e.target.value)}
              placeholder="Your full name"
              disabled={disabled}
              className={inputCls}
            />
          </Field>

          {/* Aadhaar Number */}
          <Field icon={CreditCard} label="Aadhaar Number">
            <input
              type="text"
              value={aadhaarNumber}
              onChange={e => setAadhaarNumber(e.target.value.replace(/\D/g, '').slice(0, 12))}
              placeholder="12-digit Aadhaar number"
              inputMode="numeric"
              maxLength={12}
              disabled={disabled}
              className={inputCls}
            />
            <p className="text-xs text-slate-500 mt-1">{aadhaarNumber.length}/12 digits</p>
          </Field>

          {/* Creation Name */}
          <Field icon={Tag} label="Creation Name">
            <input
              type="text"
              value={creationName}
              onChange={e => setCreationName(e.target.value)}
              placeholder="e.g. My Novel, Logo Design, Song Title…"
              disabled={disabled}
              className={inputCls}
            />
          </Field>

          {/* Creation Details */}
          <Field icon={FileText} label="Creation Details">
            <textarea
              rows={4}
              value={creationDetails}
              onChange={e => setCreationDetails(e.target.value)}
              placeholder="Describe your creation — type, date, unique characteristics…"
              disabled={disabled}
              className={`${inputCls} resize-none`}
            />
          </Field>

          {/* File Upload */}
          <Field icon={Upload} label="Upload File">
            <div
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => !disabled && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer
                ${file ? 'border-violet-500/60 bg-violet-500/5' : 'border-[#334155] hover:border-violet-500/40'}
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                disabled={disabled}
                className="hidden"
              />
              {file ? (
                <div>
                  <CheckCircle2 size={28} className="text-violet-400 mx-auto mb-2" />
                  <p className="text-slate-200 text-sm font-medium">{file.name}</p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {(file.size / 1024).toFixed(1)} KB — click to replace
                  </p>
                </div>
              ) : (
                <div>
                  <Upload size={28} className="text-slate-500 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm">Drag & drop or click to upload</p>
                  <p className="text-slate-500 text-xs mt-1">PNG, JPG, PDF, MP3 up to 50 MB</p>
                </div>
              )}
            </div>
          </Field>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/25 rounded-xl px-4 py-3">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Loading status */}
          {loading && (
            <div className="flex items-center gap-3 bg-violet-500/10 border border-violet-500/20 rounded-xl px-4 py-3">
              <Loader2 size={16} className="text-violet-400 animate-spin shrink-0" />
              <p className="text-violet-300 text-sm">
                {step === 1 && 'Uploading file to IPFS…'}
                {step === 2 && 'Waiting for transaction confirmation…'}
              </p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={disabled}
            className="w-full flex items-center justify-center gap-2 py-3 px-6 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                {step === 1 ? 'Uploading to IPFS…' : 'Confirming Transaction…'}
              </>
            ) : (
              <>
                <PlusSquare size={18} />
                Register & Mint NFT
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

