'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AuthUser } from '@/types';
import { Phone, Loader2, ShieldCheck } from 'lucide-react';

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
        width: 320,
      });
      return true;
    };

    if (!tryInit()) {
      const timer = setInterval(() => {
        if (tryInit()) clearInterval(timer);
      }, 300);
      return () => clearInterval(timer);
    }
  }, [googleClientId, pendingPhoneUser, onAuthenticated]);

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
          <div className="flex justify-center">
            <div className="bg-white rounded-2xl px-4 py-2 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/sudigali-logo.jpg"
                alt="Sudigali Prints"
                className="h-10 w-auto object-contain"
              />
            </div>
          </div>

          <div className="text-center">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto mb-3">
              <Phone className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-black text-white">
              Welcome, {pendingPhoneUser.name}!
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Enter your mobile number to continue to your{' '}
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 text-center">
        {/* Sudigali Prints Brand Logo */}
        <div className="flex justify-center">
          <div className="bg-white rounded-2xl px-5 py-3 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/sudigali-logo.jpg"
              alt="Sudigali Prints"
              className="h-14 w-auto object-contain"
            />
          </div>
        </div>

        <div>
          <h1 className="text-xl font-black text-white tracking-tight">
            5-Step Custom Calendar Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            Sign in or create your account instantly with Google
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs text-left">
            {error}
          </div>
        )}

        {/* Continue with Google Only */}
        <div className="flex flex-col items-center justify-center py-2">
          {loading ? (
            <div className="py-3 flex items-center gap-2 text-xs text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
              <span>Signing you in with Google...</span>
            </div>
          ) : googleClientId ? (
            <div ref={googleBtnRef} className="min-h-[44px] flex justify-center" />
          ) : (
            <div className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400">
              Loading Google Sign-In...
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          New users automatically start as Customers and will be asked for their mobile number once. Admins &amp; Employees are routed directly to their assigned dashboard.
        </p>
      </div>
    </div>
  );
};
