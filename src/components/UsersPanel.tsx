import React, { useState } from 'react';
import { UserAccount, UserRole } from '../types';
import { Users, UserPlus, KeyRound, Shield, Search, Power, Trash2 } from 'lucide-react';

interface UsersPanelProps {
  usersList: UserAccount[];
  currentUser: UserAccount;
  onSaveNewUser: (u: Omit<UserAccount, 'id'>) => void;
  onToggleUserStatus: (username: string) => void;
  onDeleteUser: (username: string) => void;
  onOpenResetPasswordModal: (targetUsername?: string) => void;
}

export const UsersPanel: React.FC<UsersPanelProps> = ({
  usersList,
  currentUser,
  onSaveNewUser,
  onToggleUserStatus,
  onDeleteUser,
  onOpenResetPasswordModal,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Add user form state
  const [newUsername, setNewUsername] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('Pharmacist');
  const [newUserPassword, setNewUserPassword] = useState('pharma123');
  const [formError, setFormError] = useState('');

  const filteredUsers = usersList.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        u.username.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        u.role.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!newUsername.trim() || !newUserEmail.trim() || !newUserPassword.trim()) {
      setFormError('Please fill in Username, Email, and Password.');
      return;
    }

    if (usersList.some(u => u.username.toLowerCase() === newUsername.trim().toLowerCase())) {
      setFormError(`User "${newUsername.trim()}" already exists!`);
      return;
    }

    onSaveNewUser({
      username: newUsername.trim(),
      email: newUserEmail.trim(),
      role: newUserRole,
      status: 'Active',
      lastLogin: 'Never',
      password: newUserPassword.trim(),
      createdAt: new Date().toISOString()
    });

    setNewUsername('');
    setNewUserEmail('');
    setNewUserPassword('pharma123');
    setShowAddForm(false);
  };

  const getRoleBadgeClass = (role: string) => {
    const r = role.toLowerCase();
    if (r.includes('admin')) return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
    if (r.includes('pharmacist')) return 'bg-teal-500/20 text-teal-300 border-teal-500/30';
    if (r.includes('cashier')) return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
    return 'bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/10';
  };

  return (
    <div className="space-y-5">
      {/* HEADER & ACTIONS */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-400" />
          <span>User Management & Staff Security</span>
        </h2>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onOpenResetPasswordModal()}
            className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-600/20"
          >
            <KeyRound className="w-3.5 h-3.5" /> Reset Password by Role
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <UserPlus className="w-3.5 h-3.5" /> {showAddForm ? 'Cancel' : 'Add New User'}
          </button>
        </div>
      </div>

      {/* ADD USER FORM */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="bg-zinc-50 dark:bg-[#141419] border border-indigo-500/30 p-4 rounded-xl space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-indigo-400" /> Create Staff Account
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Username *</label>
              <input
                type="text"
                value={newUsername}
                onChange={e => setNewUsername(e.target.value)}
                placeholder="e.g. pharmacist_john"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Email Address *</label>
              <input
                type="email"
                value={newUserEmail}
                onChange={e => setNewUserEmail(e.target.value)}
                placeholder="john@pharmapro.com"
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Role *</label>
              <select
                value={newUserRole}
                onChange={e => setNewUserRole(e.target.value as UserRole)}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white"
              >
                <option value="Administrator">Administrator</option>
                <option value="Pharmacist">Pharmacist</option>
                <option value="Cashier">Cashier</option>
                <option value="Inventory Manager">Inventory Manager</option>
                <option value="Viewer">Viewer</option>
              </select>
            </div>
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Initial Password *</label>
              <input
                type="text"
                value={newUserPassword}
                onChange={e => setNewUserPassword(e.target.value)}
                className="w-full bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded px-2.5 py-1.5 text-zinc-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs text-rose-400 font-semibold">{formError}</p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded cursor-pointer"
            >
              💾 Save Account
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* SEARCH & FILTERS */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="🔍 Search username, email, or role..."
            className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
        >
          <option value="all">All Roles</option>
          <option value="Administrator">Administrator</option>
          <option value="Pharmacist">Pharmacist</option>
          <option value="Cashier">Cashier</option>
          <option value="Inventory Manager">Inventory Manager</option>
        </select>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      {/* USER TABLE */}
      <div className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 dark:bg-[#141419] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
            <tr>
              <th className="p-3">Username</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
              <th className="p-3">Last Login</th>
              <th className="p-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-zinc-500 italic">
                  No users found.
                </td>
              </tr>
            ) : (
              filteredUsers.map(u => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <td className="p-3 font-semibold text-zinc-900 dark:text-white">{u.username}</td>
                  <td className="p-3 text-zinc-500 dark:text-zinc-400">{u.email}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${getRoleBadgeClass(u.role)}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${u.status === 'Active' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="p-3 text-zinc-500 dark:text-zinc-400">{u.lastLogin || 'Recent'}</td>
                  <td className="p-3 text-center">
                    <div className="flex justify-center gap-1.5">
                      <button
                        onClick={() => onOpenResetPasswordModal(u.username)}
                        className="p-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 rounded border border-amber-500/20 cursor-pointer"
                        title="Reset Password"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onToggleUserStatus(u.username)}
                        className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded border border-zinc-200 dark:border-white/10 cursor-pointer"
                        title={u.status === 'Active' ? 'Suspend Account' : 'Activate Account'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteUser(u.username)}
                        disabled={u.username === 'admin'}
                        className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded border border-rose-500/20 disabled:opacity-30 cursor-pointer"
                        title="Delete User"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
