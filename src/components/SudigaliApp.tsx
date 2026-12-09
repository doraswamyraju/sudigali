'use client';

import React, { useState, useEffect } from 'react';
import { AuthUser } from '@/types';
import { AuthGateModal } from './AuthGateModal';
import { FiveStepCalendarWizard } from './FiveStepCalendarWizard';
import { BulkAssetsMgmtView } from './BulkAssetsMgmtView';
import { OrdersQueueView } from './OrdersQueueView';
import { UsersManagementView } from './UsersManagementView';
import {
  ShoppingBag,
  FolderPlus,
  Users,
  LogOut,
  Sparkles,
} from 'lucide-react';

type ActiveTab = 'builder' | 'orders' | 'assets' | 'users';

function defaultTabForRole(role: AuthUser['role']): ActiveTab {
  if (role === 'superadmin') return 'users';
  if (role === 'admin' || role === 'employee') return 'orders';
  return 'builder';
}

export const SudigaliApp: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [requiresPhone, setRequiresPhone] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('builder');
  const [hydrating, setHydrating] = useState(true);

  // Restore session and refresh latest role/phone from database on load
  useEffect(() => {
    const raw = localStorage.getItem('sudigali_session');
    if (!raw) {
      setHydrating(false);
      return;
    }

    try {
      const parsed = JSON.parse(raw) as AuthUser;
      fetch(`/api/auth?id=${encodeURIComponent(parsed.id)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const effective = d?.user || parsed;
          setUser(effective);
          localStorage.setItem('sudigali_session', JSON.stringify(effective));
          setRequiresPhone(!effective.phone?.trim());
          setActiveTab(defaultTabForRole(effective.role));
        })
        .catch(() => {
          setUser(parsed);
          setRequiresPhone(!parsed.phone?.trim());
          setActiveTab(defaultTabForRole(parsed.role));
        })
        .finally(() => setHydrating(false));
    } catch {
      localStorage.removeItem('sudigali_session');
      setHydrating(false);
    }
  }, []);

  if (hydrating) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 bg-slate-950 text-xs font-mono text-slate-400">
        <div className="bg-white rounded-2xl px-4 py-2 shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sudigali-logo.jpg"
            alt="Sudigali Prints"
            className="h-10 w-auto object-contain"
          />
        </div>
        <span>Loading Sudigali Prints Studio...</span>
      </div>
    );
  }

  // Gate 1: Not signed in OR Gate 2: First-time Google user missing phone number
  if (!user || requiresPhone) {
    return (
      <AuthGateModal
        pendingPhoneUser={user && requiresPhone ? user : null}
        onAuthenticated={(u, needPhone) => {
          setUser(u);
          localStorage.setItem('sudigali_session', JSON.stringify(u));
          setRequiresPhone(needPhone);
          if (!needPhone) {
            setActiveTab(defaultTabForRole(u.role));
          }
        }}
        onPhoneCompleted={(updated) => {
          setUser(updated);
          localStorage.setItem('sudigali_session', JSON.stringify(updated));
          setRequiresPhone(false);
          setActiveTab(defaultTabForRole(updated.role));
        }}
      />
    );
  }

  const isStaff =
    user.role === 'employee' ||
    user.role === 'admin' ||
    user.role === 'superadmin';
  const isAdminOrSuper =
    user.role === 'admin' || user.role === 'superadmin';

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      <aside className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col justify-between select-none shrink-0">
        <div>
          <div className="px-4 py-3.5 border-b border-slate-800 flex flex-col items-center gap-1.5">
            <div className="w-full bg-white rounded-xl px-3 py-2 flex items-center justify-center shadow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/sudigali-logo.jpg"
                alt="Sudigali Prints"
                className="h-9 w-auto object-contain"
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase">
              5-Step Calendar Studio
            </span>
          </div>

          <div className="p-4 mx-3 my-3 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs font-bold text-white truncate">{user.name}</p>
            <p className="text-[10px] font-mono text-slate-400 truncate">{user.phone}</p>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[9px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30">
              {user.role} Panel
            </span>
          </div>

          <nav className="px-3 space-y-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold transition ${
                activeTab === 'builder'
                  ? 'bg-rose-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>5-Step Calendar</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold transition ${
                activeTab === 'orders'
                  ? 'bg-rose-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isStaff ? 'Production Queue' : 'My Orders'}</span>
            </button>

            {isStaff && (
              <button
                type="button"
                onClick={() => setActiveTab('assets')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold transition ${
                  activeTab === 'assets'
                    ? 'bg-rose-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <FolderPlus className="w-4 h-4" />
                <span>Bulk Assets &amp; Drive</span>
              </button>
            )}

            {isAdminOrSuper && (
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold transition ${
                  activeTab === 'users'
                    ? 'bg-rose-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>
                  {user.role === 'superadmin'
                    ? 'All Users (Super Admin)'
                    : 'Employees & Customers'}
                </span>
              </button>
            )}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('sudigali_session');
              setUser(null);
            }}
            className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-slate-950">
        {activeTab === 'builder' && (
          <FiveStepCalendarWizard
            user={user}
            onOrderPlaced={() => setActiveTab('orders')}
          />
        )}
        {activeTab === 'orders' && <OrdersQueueView user={user} />}
        {activeTab === 'assets' && isStaff && <BulkAssetsMgmtView user={user} />}
        {activeTab === 'users' && isAdminOrSuper && (
          <UsersManagementView currentUser={user} />
        )}
      </main>
    </div>
  );
};
