'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, AlertCircle, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { KiranaLogo } from '@/components/KiranaLogo';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Unable to update password right now.');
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

        <h1 className="font-headline text-headline-md text-on-surface">Choose a new password</h1>

        {error && (
          <div className="mt-lg p-md rounded-md bg-error-container text-on-error-container flex items-center gap-sm font-body text-body-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="mt-lg flex flex-col gap-md">
          <div>
            <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="password">
              New Password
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
            className="w-full inline-flex items-center justify-center gap-sm px-lg py-md rounded-md bg-primary text-on-primary hover:bg-secondary font-label text-label-lg transition-colors duration-state-change disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>{loading ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
