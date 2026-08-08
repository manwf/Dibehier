import React from 'react';
import { UserAccount, StoreSettings } from '../types';
import { LogOut, Clock, UserCheck, Sun, Moon, MapPin } from 'lucide-react';
import { RxLogo } from './RxLogo';

interface HeaderProps {
  currentUser: UserAccount;
  settings: StoreSettings;
  remainingInactivitySeconds: number;
  onToggleTheme: () => void;
  onLogout: () => void;
  onOpenAILocation?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  settings,
  remainingInactivitySeconds,
  onToggleTheme,
  onLogout,
  onOpenAILocation,
}) => {
  const isDark = settings.theme !== 'light';

  const formatTime = (seconds: number) => {
    if (seconds <= 0 || !settings.autoLogoutMinutes) return 'Off';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const getRoleBadgeClass = (role: string) => {
    const r = role.toLowerCase();
    if (r.includes('admin')) return 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-500/30';
    if (r.includes('manager')) return 'bg-blue-500/20 text-blue-600 dark:text-blue-300 border-blue-500/30';
    if (r.includes('cashier')) return 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/30';
    return 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border-purple-500/30';
  };

  return (
    <header className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white p-4 rounded-2xl flex flex-wrap justify-between items-center gap-3 mb-5 shadow-lg transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 p-1.5 shadow-sm">
          <RxLogo className="w-9 h-9" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
            <span>{settings.storeName || 'PharmaPro'}</span>
            <span className="text-indigo-600 dark:text-indigo-400 text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-500/20">
              {settings.branch || 'Main Branch'}
            </span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Pharmacy Management System</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap text-xs sm:text-sm">
        {/* User Info */}
        <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-900/80 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-white/5">
          <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">{currentUser.username}</span>
          <span className={`text-[11px] px-2 py-0.5 rounded-full border font-bold ${getRoleBadgeClass(currentUser.role)}`}>
            {currentUser.role}
          </span>
        </div>

        {/* Inactivity Logout Counter */}
        <div
          className="flex items-center gap-1.5 text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/40 px-3 py-1.5 rounded-xl font-medium"
          title={settings.autoLogoutMinutes ? `Auto-logout in ${settings.autoLogoutMinutes} mins of inactivity` : 'Auto-logout disabled'}
        >
          <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Auto-Logout: <strong>{formatTime(remainingInactivitySeconds)}</strong></span>
        </div>

        {/* Send Location AI Button */}
        {onOpenAILocation && (
          <button
            onClick={onOpenAILocation}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/30 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shadow-sm shadow-indigo-600/20"
            title="Send Pharmacy Location & Directions to Customer via AI Text"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-300" />
            <span>Send Location (AI)</span>
          </button>
        )}

        {/* Light / Dark Mode Toggle */}
        <button
          onClick={onToggleTheme}
          className="flex items-center gap-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/5 dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-white/10 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shadow-sm"
          title={`Switch to ${isDark ? 'Light' : 'Dark'} Theme`}
        >
          {isDark ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
              <span>Dark Mode</span>
            </>
          )}
        </button>

        {/* Logout */}
        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shadow-sm"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
};
