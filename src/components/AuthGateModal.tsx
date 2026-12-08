'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AuthUser } from '@/types';
import { Calendar, Lock, Phone, Loader2, ShieldCheck } from 'lucide-react';

interface Props {
  pendingPhoneUser?: AuthUser | null;
  onAuthenticated: (user: AuthUser, requiresPhone: boolean) => void;
  onPhoneCompleted: (user: AuthUser) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            options: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

export const AuthGateModal: React.FC<Props> = ({
  pendingPhoneUser,
  onAuthenticated,
  onPhoneCompleted,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [googleClientId, setGoogleClientId] = useState(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const [firstTimePhone, setFirstTimePhone] = useState('');

  // Load Google Client ID from runtime server env so VPS .env updates work without rebuild
  useEffect(() => {
    fetch('/api/auth')
      .then((r) => r.json())
      .then((d) => {
        if (d.googleClientId) setGoogleClientId(d.googleClientId);
      })
      .catch(() => {});
  }, []);

  // Initialize Google Identity Services button whenever clientId is available
  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current || pendingPhoneUser) return;

    const tryInit = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !googleBtnRef.current) return false;
      googleBtnRef.current.innerHTML = '';
      gsi.initialize({
        client_id: googleClientId,
        callback: async (resp: { credential: string }) => {
          setError('');
          setLoading(true);
          try {
            const res = await fetch('/api/auth', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'google',
                credential: resp.credential,
              }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Google sign-in failed');
            onAuthenticated(data.user, Boolean(data.requiresPhone));
          } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Google login failed');
          } finally {
            setLoading(false);
          }
        },
      });
      gsi.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 340,
      });
      return true;
    };

    if (!tryInit()) {
      const timer = setInterval(() => {
        if (tryInit()) clearInterval(timer);
      }, 350);
      return () => clearInterval(timer);
    }
  }, [googleClientId, pendingPhoneUser, onAuthenticated]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'signup'
            ? { action: 'signup', name, email, phone, password }
            : { action: 'login', email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      onAuthenticated(data.user, Boolean(data.requiresPhone));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPhoneUser) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete_phone',
          userId: pendingPhoneUser.id,
          phone: firstTimePhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save phone number');
      onPhoneCompleted(data.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save phone');
    } finally {
      setLoading(false);
    }
  };

  // MANDATORY FIRST-TIME GOOGLE SIGN-IN PHONE NUMBER GATE
  if (pendingPhoneUser) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
        <form
          onSubmit={handleSavePhone}
          className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto mb-3">
              <Phone className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-black text-white">
              Welcome, {pendingPhoneUser.name}!
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Please enter your mobile number to continue to your{' '}
              <span className="text-rose-400 font-bold uppercase">
                {pendingPhoneUser.role}
              </span>{' '}
              dashboard.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1.5">
              Mobile / WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              autoFocus
              value={firstTimePhone}
              onChange={(e) => setFirstTimePhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-rose-500 focus:outline-none font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>Save Phone &amp; Open Dashboard →</span>
          </button>
        </form>
      </div>
    );
  }

  const quickDemoAccounts = [
    { label: 'Super Admin', email: 'rajugariventures@gmail.com', pass: 'Super@2027' },
    { label: 'Admin', email: 'admin@sudigali.sriddha.com', pass: 'Admin@2027' },
    { label: 'Employee', email: 'employee@sudigali.sriddha.com', pass: 'Staff@2027' },
    { label: 'Customer', email: 'customer@sudigali.sriddha.com', pass: 'User@2027' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5 my-4">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white mx-auto mb-3 shadow-lg">
            <Calendar className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-white tracking-tight">
            Sudigali Calendar Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Sign in with Google or your account credentials
          </p>
        </div>

        {/* Google Sign In Button */}
        <div className="flex flex-col items-center gap-2">
          {googleClientId ? (
            <div ref={googleBtnRef} className="min-h-[44px] flex justify-center" />
          ) : (
            <div className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 text-center">
              Google Login ready — configure <code className="text-amber-400">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in <code className="text-amber-400">.env</code> to display the Continue with Google button.
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 text-[10px] text-slate-500 uppercase font-bold">
          <div className="flex-1 h-px bg-slate-800" />
          <span>Or use Email</span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        {/* Quick Demo Switcher */}
        <div className="grid grid-cols-2 gap-2">
          {quickDemoAccounts.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setMode('signin');
                setEmail(acc.email);
                setPassword(acc.pass);
              }}
              className={`p-2 rounded-xl border text-left text-[11px] transition ${
                email === acc.email
                  ? 'bg-slate-800 border-rose-500 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span className="font-bold block">{acc.label}</span>
              <span className="font-mono text-[9px] truncate block">{acc.email}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`py-1.5 rounded-lg font-bold ${
              mode === 'signin' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`py-1.5 rounded-lg font-bold ${
              mode === 'signup' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            Customer Sign Up
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleCredentialsSubmit} className="space-y-3 text-xs">
          {mode === 'signup' && (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
              />
            </>
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email *"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password *"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
