'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { KiranaLogo } from '@/components/KiranaLogo';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setSent(true);
    } catch {
      setError('Unable to send reset email right now.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-lg">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-sm">
        <div className="flex items-center gap-sm mb-lg">
          <KiranaLogo size={36} />
          <p className="font-headline text-title-lg text-on-surface">Kirana AI</p>
        </div>

        <h1 className="font-headline text-headline-md text-on-surface">Reset your password</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-xs">
          Enter your registered email address and we will send you a password reset link.
        </p>

        {error && (
          <div className="mt-lg p-md rounded-md bg-error-container text-on-error-container flex items-center gap-sm font-body text-body-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {sent ? (
          <div className="mt-lg p-md rounded-md bg-success-container text-on-success-container flex items-start gap-sm font-body text-body-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>Reset link sent! Check your inbox and follow the link to choose a new password.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-lg flex flex-col gap-md">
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

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-sm px-lg py-md rounded-md bg-primary text-on-primary hover:bg-secondary font-label text-label-lg transition-colors duration-state-change disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
            </button>
          </form>
        )}

        <div className="mt-lg">
          <Link href="/login" className="inline-flex items-center gap-xs font-label text-label-md text-primary hover:underline">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
