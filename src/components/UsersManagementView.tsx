'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AuthUser, UserRole } from '@/types';
import {
  UserPlus,
  Trash2,
  Edit3,
  Shield,
  CheckCircle2,
  Loader2,
  Search,
} from 'lucide-react';

interface Props {
  currentUser: AuthUser;
}

export const UsersManagementView: React.FC<Props> = ({ currentUser }) => {
  const isSuperAdmin = currentUser.role === 'superadmin';
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('employee');
  const [password, setPassword] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/users?requesterId=${encodeURIComponent(currentUser.id)}`
      );
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } finally {
      setLoading(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setPhone('');
    setRole('employee');
    setPassword('');
    setIsActive(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterId: currentUser.id,
          user: {
            id: editingId || undefined,
            name,
            email,
            phone,
            role,
            password: password || undefined,
            isActive,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to save user');
        return;
      }
      resetForm();
      await loadUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRoleChange = async (u: AuthUser, nextRole: UserRole) => {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requesterId: currentUser.id,
        user: {
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: nextRole,
          isActive: u.isActive,
        },
      }),
    });
    if (res.ok) loadUsers();
    else {
      const d = await res.json();
      alert(d.error || 'Role update failed');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Delete this user account?')) return;
    const res = await fetch(
      `/api/users?requesterId=${encodeURIComponent(currentUser.id)}&id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) loadUsers();
    else {
      const d = await res.json();
      alert(d.error || 'Delete failed');
    }
  };

  const assignableRoles: UserRole[] = isSuperAdmin
    ? ['superadmin', 'admin', 'employee', 'customer']
    : ['employee', 'customer'];

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.phone || '').includes(search)
  );

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[10px] font-bold uppercase tracking-wider">
          {isSuperAdmin ? 'Super Admin User Control' : 'Admin User Management (Employees & Customers)'}
        </span>
        <h2 className="text-2xl font-black text-white mt-1">
          Users &amp; Role Assignment
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          {isSuperAdmin
            ? 'Super Admin can create and manage all roles (Super Admin, Admin, Employee, Customer), including Google Sign-In users.'
            : 'Admin can view and manage Employees and Customers (Admin & Super Admin accounts remain hidden).'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
        {/* Create / Edit Form */}
        <form
          onSubmit={handleSaveUser}
          className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3.5 h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-rose-500" />
              {editingId ? 'Edit User' : 'Create / Pre-Assign User'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-slate-400 hover:text-white underline"
              >
                Cancel
              </button>
            )}
          </div>

          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name *"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Google / Login Email *"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
          />

          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone Number (leave blank to prompt on Google login)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
          />

          <div>
            <label className="text-slate-400 font-bold block mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold uppercase"
            >
              {assignableRoles.map((r) => (
                <option key={r} value={r}>
                  {r.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              editingId
                ? 'New Password (leave blank to keep existing)'
                : 'Initial Password (optional for Google users)'
            }
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
          />

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-rose-500"
            />
            <span>Account Active</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{editingId ? 'Save User Changes' : 'Save User'}</span>
          </button>
        </form>

        {/* Users Table */}
        <div className="lg:col-span-8 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-white"
            />
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-400">Loading users...</div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((u) => (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white truncate">{u.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-800 text-amber-300">
                        {u.authProvider}
                      </span>
                      {!u.isActive && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-slate-400 truncate">{u.email}</p>
                    <p className="text-slate-500">
                      Phone: {u.phone ? <span className="text-emerald-400">{u.phone}</span> : <span className="text-amber-400">Pending First Login</span>}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-xl px-2 py-1">
                      <Shield className="w-3.5 h-3.5 text-rose-400" />
                      <select
                        value={u.role}
                        onChange={(e) => handleQuickRoleChange(u, e.target.value as UserRole)}
                        className="bg-transparent text-white font-bold uppercase text-[11px] focus:outline-none"
                      >
                        {assignableRoles.map((r) => (
                          <option key={r} value={r} className="bg-slate-900">
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(u.id);
                        setName(u.name);
                        setEmail(u.email);
                        setPhone(u.phone);
                        setRole(u.role);
                        setIsActive(u.isActive);
                        setPassword('');
                      }}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                      title="Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {u.id !== currentUser.id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u.id)}
                        className="p-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-300"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
