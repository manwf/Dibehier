import React, { useEffect, useState } from 'react';
import { Copy, KeyRound, ShieldCheck, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import { getLicenseStatus, License, LicenseStatus } from '../lib/licensing';

export const ActivationScreen: React.FC<{ onActivated: () => void }> = ({ onActivated }) => {
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [licenseCode, setLicenseCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { getLicenseStatus().then(setStatus); }, []);
  const copyDeviceId = async () => { if (status?.deviceId) { try { await navigator.clipboard.writeText(status.deviceId); } catch {} } };
  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (!licenseCode.trim()) { setError('Please enter your activation code.'); return; }
    setBusy(true);
    try {
      const result = await License.activate({ licenseCode: licenseCode.trim() });
      if (result.active) { setStatus(result); onActivated(); }
      else setError(result.message || 'The activation code is invalid.');
    } catch (err: any) { setError(err?.message || 'Activation failed. Please check the code and try again.'); }
    finally { setBusy(false); }
  };
  return <div className="min-h-screen bg-zinc-100 dark:bg-[#0a0a0b] flex items-center justify-center p-4">
    <div className="w-full max-w-md bg-white dark:bg-[#0f0f13] rounded-2xl border border-zinc-200 dark:border-white/10 shadow-2xl p-7">
      <div className="text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-indigo-600/15 border border-indigo-500/25 flex items-center justify-center mb-4"><ShieldCheck className="w-9 h-9 text-indigo-500" /></div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Activate Dibehier Pharmacy</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2">This application must be activated for this device before it can be used.</p>
      </div>
      <div className="mt-6 rounded-xl bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2"><Smartphone className="w-4 h-4 text-indigo-400" />Device ID</div>
        <div className="flex gap-2">
          <div className="flex-1 rounded-lg bg-white dark:bg-[#0b0b0e] border border-zinc-200 dark:border-white/10 px-3 py-2.5 font-mono text-xs text-zinc-800 dark:text-zinc-200 break-all">{status?.deviceId || 'Loading...'}</div>
          <button type="button" onClick={copyDeviceId} disabled={!status?.deviceId} className="px-3 rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300"><Copy className="w-4 h-4" /></button>
        </div>
      </div>
      <form onSubmit={handleActivate} className="mt-5 space-y-4">
        <div><label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">Activation Code</label>
          <div className="relative"><KeyRound className="absolute left-3 top-3 w-4 h-4 text-indigo-400" />
            <textarea value={licenseCode} onChange={e => setLicenseCode(e.target.value)} placeholder="Paste the activation code supplied by the owner" rows={4} className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg pl-9 pr-3 py-2.5 text-xs font-mono text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 resize-none" />
          </div>
        </div>
        {error && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs flex gap-2"><AlertCircle className="w-4 h-4 shrink-0" /><span>{error}</span></div>}
        <button type="submit" disabled={busy || !status?.deviceId} className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg text-sm flex items-center justify-center gap-2">{busy ? 'Verifying...' : <><CheckCircle2 className="w-4 h-4" />Activate Application</>}</button>
      </form>
      <p className="mt-5 text-center text-[11px] text-zinc-500 dark:text-zinc-400">Contact the application owner to obtain a license for this Device ID.</p>
    </div>
  </div>;
};
