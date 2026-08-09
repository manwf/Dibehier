import React, { useState } from 'react';
import { UserAccount } from '../types';
import { KeyRound, Lock, X, Check, Shield } from 'lucide-react';

interface PasswordModalProps {
  isOpen: boolean;
  subtext?: string;
  onConfirm: (pwd: string) => boolean;
  onClose: () => void;
}

export const PasswordModal: React.FC<PasswordModalProps> = ({ isOpen, subtext, onConfirm, onClose }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const success = onConfirm(password.trim());
    if (success) {
      setPassword('');
      onClose();
    } else {
      setError('❌ Invalid security password. Access denied.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-50 dark:bg-[#141419] border border-rose-500/30 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-rose-400" />
            <span>Security Authorization Required</span>
          </h3>
          <button onClick={onClose} className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-900 dark:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
          {subtext || 'Enter your password or administrator password to authorize scrapping or restoring inventory.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Security Password *</label>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-300 dark:border-white/20 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-400">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md shadow-rose-600/20"
            >
              <KeyRound className="w-4 h-4" /> Confirm Action
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdminResetPasswordModalProps {
  isOpen: boolean;
  usersList: UserAccount[];
  preselectedUsername?: string;
  onResetPassword: (targetUsername: string, newPwd: string, adminAuthPwd: string) => boolean;
  onClose: () => void;
}

export const AdminResetPasswordModal: React.FC<AdminResetPasswordModalProps> = ({
  isOpen,
  usersList,
  preselectedUsername,
  onResetPassword,
  onClose,
}) => {
  const [targetUsername, setTargetUsername] = useState(preselectedUsername || (usersList[0]?.username || ''));
  const [newPassword, setNewPassword] = useState('Pharma#' + Math.random().toString(36).slice(-4));
  const [adminAuthPwd, setAdminAuthPwd] = useState('');
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{ username: string; pwd: string } | null>(null);

  if (!isOpen) return null;

  const handleGenerateRandom = () => {
    setNewPassword('Pharma#' + Math.random().toString(36).slice(-4));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!targetUsername) {
      setError('Please select a user account.');
      return;
    }
    if (!newPassword.trim()) {
      setError('Please enter a new password.');
      return;
    }
    if (!adminAuthPwd.trim()) {
      setError('Admin security authorization password required.');
      return;
    }

    const success = onResetPassword(targetUsername, newPassword.trim(), adminAuthPwd.trim());
    if (success) {
      setSuccessInfo({ username: targetUsername, pwd: newPassword.trim() });
    } else {
      setError('❌ Invalid Admin authorization password.');
    }
  };

  const targetUserObj = usersList.find(u => u.username === targetUsername);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-50 dark:bg-[#141419] border border-amber-500/30 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <span>Role-Based Admin Password Reset</span>
          </h3>
          <button onClick={onClose} className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-900 dark:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {!successInfo ? (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">1. Select Target Account *</label>
              <select
                value={targetUsername}
                onChange={e => setTargetUsername(e.target.value)}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-lg p-2.5 text-zinc-900 dark:text-white"
              >
                {usersList.map(u => (
                  <option key={u.id} value={u.username}>
                    {u.username} ({u.role}) - {u.email}
                  </option>
                ))}
              </select>
            </div>

            {targetUserObj && (
              <div className="bg-zinc-100 dark:bg-[#0a0a0d] p-2.5 rounded-lg border border-zinc-200 dark:border-white/10 flex justify-between text-zinc-500 dark:text-zinc-400 text-[11px]">
                <span>Role: <strong className="text-indigo-400">{targetUserObj.role}</strong></span>
                <span>Email: <strong className="text-zinc-800 dark:text-zinc-200">{targetUserObj.email}</strong></span>
              </div>
            )}

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">2. New Password *</label>
                <button
                  type="button"
                  onClick={handleGenerateRandom}
                  className="text-[11px] text-indigo-400 hover:underline cursor-pointer"
                >
                  ⚡ Auto-Generate
                </button>
              </div>
              <input
                type="text"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-lg p-2 text-zinc-900 dark:text-white font-mono"
              />
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl space-y-1">
              <label className="block font-semibold text-amber-300">3. Admin Security Authorization *</label>
              <input
                type="password"
                value={adminAuthPwd}
                onChange={e => setAdminAuthPwd(e.target.value)}
                placeholder="Enter Admin Password to confirm reset"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-300 dark:border-white/20 rounded-lg p-2 text-zinc-900 dark:text-white"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-400">{error}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-600/20"
              >
                <KeyRound className="w-4 h-4" /> Reset Password Now
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl text-xs">
            <div className="font-bold text-emerald-300 text-sm flex items-center gap-1.5">
              <Check className="w-5 h-5 text-emerald-400" /> Password Successfully Reset!
            </div>
            <p className="text-zinc-700 dark:text-zinc-300">
              Account: <strong className="text-zinc-900 dark:text-white">{successInfo.username}</strong>
            </p>
            <p className="text-zinc-700 dark:text-zinc-300">
              New Password: <code className="bg-black/50 px-2 py-1 rounded text-amber-300 font-mono font-bold text-sm">{successInfo.pwd}</code>
            </p>
            <div className="pt-2 flex justify-end">
              <button
                onClick={onClose}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
