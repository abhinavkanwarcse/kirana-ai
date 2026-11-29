'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, User, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { KiranaLogo } from '@/components/KiranaLogo';

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (data.session) {
        router.push('/onboarding');
        router.refresh();
      } else {
        setInfo('Account created! Please check your email to verify your address, then sign in.');
      }
    } catch {
      setError('Unable to create account right now.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-lg">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-sm">
        <div className="flex items-center gap-sm mb-lg">
          <KiranaLogo size={36} />
          <div>
            <p className="font-headline text-title-lg text-on-surface leading-tight">Kirana AI</p>
            <p className="font-body text-body-sm text-on-surface-variant">Smart Shop OS</p>
          </div>
        </div>

        <h1 className="font-headline text-headline-md text-on-surface">Create your shop account</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-xs">
          Start managing billing, stock, and udhaar in minutes.
        </p>

        {error && (
          <div className="mt-lg p-md rounded-md bg-error-container text-on-error-container flex items-center gap-sm font-body text-body-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mt-lg p-md rounded-md bg-success-container text-on-success-container font-body text-body-sm">
            {info}
          </div>
        )}

        <form onSubmit={handleSignup} className="mt-lg flex flex-col gap-md">
          <div>
            <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="fullName">
              Owner Full Name
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rajesh Sharma"
                className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
              />
            </div>
          </div>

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
            <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="password">
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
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
            <span>{loading ? 'Creating account...' : 'Create Account'}</span>
            {!loading ? <ArrowRight className="w-4 h-4" /> : null}
          </button>
        </form>

        <p className="mt-lg text-center font-body text-body-sm text-on-surface-variant">
          Already have an account?{' '}
          <Link href="/login" className="font-label text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
