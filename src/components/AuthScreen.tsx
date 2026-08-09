import React, { useState } from 'react';
import { UserAccount, UserRole } from '../types';
import { LogIn, UserPlus, Shield, KeyRound, User } from 'lucide-react';
import { RxLogo } from './RxLogo';

interface AuthScreenProps {
  usersList: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onSignupSuccess: (user: UserAccount) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ usersList, onLoginSuccess, onSignupSuccess }) => {
  const [isSignup, setIsSignup] = useState(false);
  
  // Login form state
  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('pharma123');
  const [loginError, setLoginError] = useState('');

  // Signup form state
  const [signupUsername, setSignupUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [signupRole, setSignupRole] = useState<UserRole>('Pharmacist');
  const [signupError, setSignupError] = useState('');
  const [signupSuccess, setSignupSuccess] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const uName = loginUsername.trim();
    const pwd = loginPassword.trim();

    if (!uName || !pwd) {
      setLoginError('Please enter both username and password.');
      return;
    }

    // Match against user list
    const match = usersList.find(
      u => u.username.toLowerCase() === uName.toLowerCase()
    );

    if (!match) {
      setLoginError('Invalid username or password.');
      return;
    }

    if (match.status === 'Suspended') {
      setLoginError('This account is suspended. Please contact system administrator.');
      return;
    }

    if (match.password && match.password !== pwd) {
      setLoginError('Incorrect password.');
      return;
    }

    // Login successful
    onLoginSuccess(match);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    setSignupSuccess('');

    const uName = signupUsername.trim();
    const email = signupEmail.trim();
    const pwd = signupPassword.trim();
    const confirm = signupConfirm.trim();

    if (!uName || !pwd || !email) {
      setSignupError('Please fill in all required fields.');
      return;
    }

    if (pwd.length < 4) {
      setSignupError('Password must be at least 4 characters.');
      return;
    }

    if (pwd !== confirm) {
      setSignupError('Passwords do not match.');
      return;
    }

    // Check duplicate
    if (usersList.some(u => u.username.toLowerCase() === uName.toLowerCase())) {
      setSignupError(`Username "${uName}" is already taken.`);
      return;
    }

    const newUser: UserAccount = {
      id: 'u_' + Date.now(),
      username: uName,
      email: email,
      role: signupRole,
      status: 'Active',
      lastLogin: 'Just now',
      password: pwd,
      createdAt: new Date().toISOString()
    };

    onSignupSuccess(newUser);
    setSignupSuccess('Account created successfully! Auto-logging in...');
    setTimeout(() => {
      onLoginSuccess(newUser);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-[#0a0a0b] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#0f0f13] p-8 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-2xl">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 mb-3 shadow-md">
            <RxLogo className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
            Pharma<span className="text-indigo-400">Pro</span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Pharmacy Management System</p>
        </div>

        {!isSignup ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-400" /> Username
              </label>
              <input
                type="text"
                value={loginUsername}
                onChange={e => setLoginUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-indigo-400" /> Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>

            {loginError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
                ⚠️ {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-4 rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20"
            >
              <LogIn className="w-4 h-4" /> Sign In
            </button>

            <div className="text-center pt-2 text-xs text-zinc-500 dark:text-zinc-400">
              New user?{' '}
              <button
                type="button"
                onClick={() => { setIsSignup(true); setLoginError(''); }}
                className="text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSignupSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Username *</label>
              <input
                type="text"
                value={signupUsername}
                onChange={e => setSignupUsername(e.target.value)}
                placeholder="e.g. john_pharma"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg px-3.5 py-2 text-sm text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Email Address *</label>
              <input
                type="email"
                value={signupEmail}
                onChange={e => setSignupEmail(e.target.value)}
                placeholder="john@pharmapro.com"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg px-3.5 py-2 text-sm text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Password *</label>
                <input
                  type="password"
                  value={signupPassword}
                  onChange={e => setSignupPassword(e.target.value)}
                  placeholder="Min 4 chars"
                  className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Confirm *</label>
                <input
                  type="password"
                  value={signupConfirm}
                  onChange={e => setSignupConfirm(e.target.value)}
                  placeholder="Re-enter"
                  className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-indigo-400" /> User Role
              </label>
              <select
                value={signupRole}
                onChange={e => setSignupRole(e.target.value as UserRole)}
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="Administrator">Administrator (Full Access)</option>
                <option value="Pharmacist">Pharmacist (Inventory + POS)</option>
                <option value="Cashier">Cashier (Sales Only)</option>
                <option value="Inventory Manager">Inventory Manager (Stock & Audit)</option>
                <option value="Viewer">Viewer (Read Only)</option>
              </select>
            </div>

            {signupError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
                ⚠️ {signupError}
              </div>
            )}

            {signupSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
                ✅ {signupSuccess}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/20"
            >
              <UserPlus className="w-4 h-4" /> Create Account
            </button>

            <div className="text-center pt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setIsSignup(false); setSignupError(''); setSignupSuccess(''); }}
                className="text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-white/10 text-center text-[11px] text-zinc-500">
          Default Password for Demo Accounts: <strong className="text-zinc-500 dark:text-zinc-400 font-mono">pharma123</strong>
        </div>
      </div>
    </div>
  );
};
