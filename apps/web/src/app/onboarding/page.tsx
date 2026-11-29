'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Store, MapPin, Phone, Globe, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES, shopOnboardingSchema, type LanguageCode } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { KiranaLogo } from '@/components/KiranaLogo';

export default function OnboardingPage() {
  const router = useRouter();
  const [shopName, setShopName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState<LanguageCode>('en');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreateShop(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = shopOnboardingSchema.safeParse({
      shopName,
      city,
      address,
      phone,
      defaultLanguage,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Please check your shop details.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc('create_shop_with_owner', {
        p_name: parsed.data.shopName,
        p_city: parsed.data.city,
        p_address: parsed.data.address || null,
        p_phone: parsed.data.phone || null,
        p_upi_id: parsed.data.upiId || null,
        p_default_language: parsed.data.defaultLanguage,
      });
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Unable to save shop profile.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-lg">
      <div className="w-full max-w-lg bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-sm">
        <div className="flex items-center gap-sm mb-lg">
          <KiranaLogo size={36} />
          <div>
            <p className="font-headline text-title-lg text-on-surface leading-tight">Kirana AI</p>
            <p className="font-body text-body-sm text-on-surface-variant">Shop Setup</p>
          </div>
        </div>

        <h1 className="font-headline text-headline-md text-on-surface">Set up your Kirana store</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-xs">
          Tell us about your shop so we can personalize your bills, GST/UPI, and AI assistant.
        </p>

        {error && (
          <div className="mt-lg p-md rounded-md bg-error-container text-on-error-container flex items-center gap-sm font-body text-body-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCreateShop} className="mt-lg flex flex-col gap-md">
          <div>
            <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="shopName">
              Shop Name
            </label>
            <div className="relative flex items-center">
              <Store className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
              <input
                id="shopName"
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Sharma Kirana Store"
                className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div>
              <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="city">
                City / Town
              </label>
              <div className="relative flex items-center">
                <MapPin className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
                <input
                  id="city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Pune"
                  className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="phone">
                Shop Phone
              </label>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9823012345"
                  className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="address">
              Shop Address
            </label>
            <input
              id="address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shop 4, Paud Road, Kothrud"
              className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
            />
          </div>

          <div>
            <label className="block font-label text-label-md text-on-surface mb-xs" htmlFor="lang">
              Preferred Language
            </label>
            <div className="relative flex items-center">
              <Globe className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
              <select
                id="lang"
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as LanguageCode)}
                className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-sm w-full inline-flex items-center justify-center gap-sm px-lg py-md rounded-md bg-primary text-on-primary hover:bg-secondary font-label text-label-lg transition-colors duration-state-change disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>{loading ? 'Creating shop...' : 'Create Shop Profile'}</span>
            {!loading ? <ArrowRight className="w-4 h-4" /> : null}
          </button>
        </form>
      </div>
    </div>
  );
}
