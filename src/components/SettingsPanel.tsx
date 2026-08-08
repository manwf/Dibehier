import React, { useState } from 'react';
import { StoreSettings } from '../types';
import { Settings, Building2, Bell, Save, Clock, Moon, Sun, Trash2, Send } from 'lucide-react';

interface SettingsPanelProps {
  settings: StoreSettings;
  onSaveSettings: (updated: StoreSettings) => void;
  onRequestResetAll: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onSaveSettings, onRequestResetAll }) => {
  const [storeName, setStoreName] = useState(settings.storeName || 'PharmaPro Pharmacy');
  const [branch, setBranch] = useState(settings.branch === 'Main Branch - Addis Ababa' ? 'Main Branch' : (settings.branch || 'Main Branch'));
  const [phone, setPhone] = useState(settings.phone || '');
  const [email, setEmail] = useState(settings.email || '');
  const [currency, setCurrency] = useState(settings.currency || 'ETB');
  const [lowStockThreshold, setLowStockThreshold] = useState(settings.lowStockThreshold || 5);
  const [expiryHorizonDays, setExpiryHorizonDays] = useState(settings.expiryHorizonDays || 90);
  const [managerPhone, setManagerPhone] = useState(settings.managerPhone || '');
  const [address, setAddress] = useState(settings.address || 'Bole Road, Near Central Hospital, Addis Ababa, Ethiopia');
  const [googleMapsUrl, setGoogleMapsUrl] = useState(settings.googleMapsUrl || 'https://maps.google.com/?q=Bole+Road+Addis+Ababa+Pharmacy');
  const [receiptFooter, setReceiptFooter] = useState(settings.receiptFooter || '');
  const [theme, setTheme] = useState<'dark' | 'light'>(settings.theme || 'dark');
  const [autoLogoutMinutes, setAutoLogoutMinutes] = useState<number>(settings.autoLogoutMinutes ?? 15);

  // Auto report state
  const [autoReportEnabled, setAutoReportEnabled] = useState(settings.autoReportEnabled ?? true);
  const [autoReportTime, setAutoReportTime] = useState(settings.autoReportTime || '18:00');
  const [autoReportPlatform, setAutoReportPlatform] = useState<'both' | 'whatsapp' | 'telegram'>(settings.autoReportPlatform || 'both');
  const [autoReportPhone, setAutoReportPhone] = useState(settings.autoReportPhone || settings.managerPhone || '');
  const [telegramChatId, setTelegramChatId] = useState(settings.telegramChatId || '');
  const [telegramBotToken, setTelegramBotToken] = useState(settings.telegramBotToken || '');

  const [msg, setMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      storeName,
      branch,
      phone,
      email,
      currency,
      lowStockThreshold: Number(lowStockThreshold) || 5,
      expiryHorizonDays: Number(expiryHorizonDays) || 90,
      managerPhone,
      address,
      googleMapsUrl,
      receiptFooter,
      theme,
      autoLogoutMinutes: Number(autoLogoutMinutes) || 0,
      autoReportEnabled,
      autoReportTime,
      autoReportPlatform,
      autoReportPhone,
      telegramChatId,
      telegramBotToken
    });

    setMsg('✅ Settings saved successfully!');
    setTimeout(() => setMsg(''), 3000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
          <span>System & Store Configuration</span>
        </h2>

        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* PHARMACY PROFILE */}
        <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
            <span>Pharmacy Profile & Business Info</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Pharmacy / Business Name</label>
              <input
                type="text"
                value={storeName}
                onChange={e => setStoreName(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Branch / Location</label>
              <input
                type="text"
                value={branch}
                onChange={e => setBranch(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Phone Number / Hotline</label>
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Pharmacy Physical Address & Landmark</label>
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="e.g. Bole Road, Near Central Hospital, Addis Ababa"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Google Maps Pin Location URL</label>
              <input
                type="text"
                value={googleMapsUrl}
                onChange={e => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Currency Code / Symbol</label>
              <input
                type="text"
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                placeholder="e.g. ETB, $, EUR"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white font-bold"
              />
            </div>
          </div>
        </div>

        {/* SECURITY & INACTIVITY LOGOUT */}
        <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
            <span>Automatic Logout & Theme Preferences</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">
                Automatic Inactivity Logout Time *
              </label>
              <select
                value={autoLogoutMinutes}
                onChange={e => setAutoLogoutMinutes(parseInt(e.target.value, 10))}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white font-bold focus:outline-none focus:border-indigo-500"
              >
                <option value={0}>Disabled (No automatic logout)</option>
                <option value={5}>5 Minutes Inactivity</option>
                <option value={10}>10 Minutes Inactivity</option>
                <option value={15}>15 Minutes Inactivity (Default)</option>
                <option value={30}>30 Minutes Inactivity</option>
                <option value={60}>60 Minutes Inactivity</option>
              </select>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                App automatically logs out active user session after specified inactive minutes.
              </p>
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">
                App Visual Theme
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/10'
                  }`}
                >
                  <Moon className="w-4 h-4" /> Dark Mode
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    theme === 'light'
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/10'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-500" /> Light Mode
                </button>
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Low Stock Warning Level (Qty)</label>
              <input
                type="number"
                min="1"
                value={lowStockThreshold}
                onChange={e => setLowStockThreshold(parseInt(e.target.value, 10) || 5)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white font-bold"
              />
            </div>

            <div>
              <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Expiry Warning Horizon (Days)</label>
              <input
                type="number"
                min="1"
                value={expiryHorizonDays}
                onChange={e => setExpiryHorizonDays(parseInt(e.target.value, 10) || 90)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white font-bold"
              />
            </div>
          </div>
        </div>
      </div>

      {/* AUTOMATIC DAILY REPORT SCHEDULER SECTION */}
      <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <Send className="w-4 h-4 text-emerald-500" />
          <span>Automatic Daily Report Schedule (WhatsApp / Telegram)</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="sm:col-span-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 p-3 rounded-xl flex items-center justify-between">
            <label className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoReportEnabled}
                onChange={e => setAutoReportEnabled(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
              Enable Automatic Scheduled Daily Sharing
            </label>
            <span className={`text-[11px] px-2 py-0.5 rounded font-bold border ${autoReportEnabled ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'}`}>
              {autoReportEnabled ? '⏰ ENABLED' : '⏸️ DISABLED'}
            </span>
          </div>

          <div>
            <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Scheduled Report Time *</label>
            <input
              type="time"
              value={autoReportTime}
              onChange={e => setAutoReportTime(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white font-bold"
            />
          </div>

          <div>
            <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Target Platform *</label>
            <select
              value={autoReportPlatform}
              onChange={e => setAutoReportPlatform(e.target.value as any)}
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white font-semibold"
            >
              <option value="both">📱 WhatsApp & Telegram</option>
              <option value="whatsapp">💬 WhatsApp Only</option>
              <option value="telegram">✈️ Telegram Only</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">WhatsApp Manager Phone Number</label>
            <input
              type="text"
              value={autoReportPhone}
              onChange={e => {
                setAutoReportPhone(e.target.value);
                setManagerPhone(e.target.value);
              }}
              placeholder="e.g. +251911234567"
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Telegram Chat ID / Username</label>
            <input
              type="text"
              value={telegramChatId}
              onChange={e => setTelegramChatId(e.target.value)}
              placeholder="e.g. @Manager or Chat ID"
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Telegram Bot Token (Optional API Auto-Push)</label>
            <input
              type="password"
              value={telegramBotToken}
              onChange={e => setTelegramBotToken(e.target.value)}
              placeholder="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
              className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-zinc-600 dark:text-zinc-400 mb-1 font-semibold">Receipt / Invoice Footer Note</label>
          <textarea
            value={receiptFooter}
            onChange={e => setReceiptFooter(e.target.value)}
            rows={2}
            className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl p-2.5 text-zinc-900 dark:text-white resize-none"
          />
        </div>
      </div>

      {/* DANGER ZONE: RESET ALL DATA */}
      <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 p-5 rounded-2xl space-y-3">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <div>
            <h3 className="text-sm font-bold text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Reset All System Data (Password Protected)</span>
            </h3>
            <p className="text-xs text-rose-600/80 dark:text-rose-400/80 mt-1">
              Wipe active testing memory to reset the application to a clean state after testing. Requires security password confirmation.
            </p>
          </div>

          <button
            type="button"
            onClick={onRequestResetAll}
            className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-rose-600/20 self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4" /> Reset All Data
          </button>
        </div>
      </div>
    </form>
  );
};
