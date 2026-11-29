'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { KiranaLogo } from '@/components/KiranaLogo';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-sidebar text-on-sidebar p-xl lg:p-3xl flex flex-col justify-between">
        <div className="flex items-center gap-sm">
          <KiranaLogo size={40} />
          <div>
            <p className="font-headline text-title-lg text-on-sidebar">Kirana AI</p>
            <p className="font-body text-body-sm text-sidebar-muted">Smart Shop OS</p>
          </div>
        </div>

        <div className="my-xl lg:my-0">
          <span className="inline-flex items-center px-sm py-xs rounded-full bg-sidebar-hover text-sidebar-muted font-label text-label-sm mb-md">
            Your Smart Kirana Business Assistant
          </span>
          <h1 className="font-headline text-headline-lg lg:text-display-md text-on-sidebar">
            Fast billing, clear stock &amp; smart udhaar in one place.
          </h1>
          <p className="font-body text-body-md text-sidebar-muted mt-md max-w-md">
            Built for Indian kirana owners. Manage POS, inventory, customer khata, expenses, and ask Kirana AI in 9 languages.
          </p>
        </div>

        <p className="font-body text-body-sm text-sidebar-muted">
          Trusted by local retailers across India
        </p>
      </div>

      {/* Right Form Card */}
      <div className="flex-1 flex items-center justify-center p-lg lg:p-2xl">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-sm">
          <h2 className="font-headline text-headline-md text-on-surface">Welcome back</h2>
          <p className="font-body text-body-md text-on-surface-variant mt-xs">
            Sign in to manage your kirana store.
          </p>

          {error && (
            <div className="mt-lg p-md rounded-md bg-error-container text-on-error-container flex items-center gap-sm font-body text-body-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-lg flex flex-col gap-md">
            <div>
              <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="email">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rajesh@sharmakirana.in"
                  className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-xs">
                <label className="font-label text-label-md text-on-surface" htmlFor="password">
                  Password
                </label>
                <Link href="/forgot-password" className="font-label text-label-sm text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-sm w-full inline-flex items-center justify-center gap-sm px-lg py-md rounded-md bg-primary text-on-primary hover:bg-secondary font-label text-label-lg transition-colors duration-state-change disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              {!loading ? <ArrowRight className="w-4 h-4" /> : null}
            </button>
          </form>

          <p className="mt-lg text-center font-body text-body-sm text-on-surface-variant">
            New to Kirana AI?{' '}
            <Link href="/signup" className="font-label text-primary hover:underline">
              Create your shop account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
