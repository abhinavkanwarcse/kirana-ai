'use client';

import React, { useEffect, useState } from 'react';
import { Store, Globe, Users, CheckCircle2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type LanguageCode, type ShopMember } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

export default function SettingsPage() {
  const { shop, profile, settings, language, setLanguage, refreshShop, t } = useShop();

  const [shopName, setShopName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [upiId, setUpiId] = useState('');
  const [fullName, setFullName] = useState('');
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxRate, setTaxRate] = useState('0');
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [members, setMembers] = useState<ShopMember[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (shop) {
      setShopName(shop.name);
      setCity(shop.city ?? '');
      setAddress(shop.address ?? '');
      setPhone(shop.phone ?? '');
      setUpiId(shop.upi_id ?? '');
    }
    if (profile) {
      setFullName(profile.full_name);
    }
    if (settings) {
      setTaxEnabled(settings.tax_enabled);
      setTaxRate(String(settings.default_tax_rate));
      setLowStockAlerts(settings.low_stock_alerts_enabled);
    }
  }, [shop, profile, settings]);

  useEffect(() => {
    if (!shop?.id) return;
    const supabase = createClient();
    supabase
      .from('shop_members')
      .select('*')
      .eq('shop_id', shop.id)
      .then(({ data }) => setMembers((data ?? []) as ShopMember[]));
  }, [shop?.id]);

  async function handleSaveAll(e: React.FormEvent) {
    e.preventDefault();
    if (!shop?.id || !profile?.id) return;
    const supabase = createClient();

    await Promise.all([
      supabase
        .from('shops')
        .update({
          name: shopName,
          city,
          address: address || null,
          phone: phone || null,
          upi_id: upiId || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', shop.id),
      supabase
        .from('profiles')
        .update({ full_name: fullName, updated_at: new Date().toISOString() })
        .eq('id', profile.id),
      supabase
        .from('shop_settings')
        .update({
          tax_enabled: taxEnabled,
          default_tax_rate: Number(taxRate) || 0,
          low_stock_alerts_enabled: lowStockAlerts,
          default_language: language,
          updated_at: new Date().toISOString(),
        })
        .eq('shop_id', shop.id),
    ]);

    await refreshShop();
    setSavedNotice('Settings saved successfully.');
    setTimeout(() => setSavedNotice(null), 3000);
  }

  return (
    <AppShell title={t.nav.settings}>
      {savedNotice && (
        <div className="p-md rounded-md bg-success-container text-on-success-container flex items-center gap-xs text-body-sm">
          <CheckCircle2 className="w-4 h-4" /> {savedNotice}
        </div>
      )}

      <form onSubmit={handleSaveAll} className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
        {/* Shop & Owner Profile */}
        <section className="xl:col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-sm flex flex-col gap-md">
          <div className="flex items-center gap-xs border-b border-outline-variant pb-sm">
            <Store className="w-5 h-5 text-primary" />
            <h2 className="font-headline text-headline-sm">Shop &amp; Owner Profile</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div>
              <label className="block font-label text-label-md mb-xs">Shop Name</label>
              <input
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-xs">Owner Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-xs">City</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-xs">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-label text-label-md mb-xs">Address</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-label text-label-md mb-xs">Shop UPI ID</label>
              <input
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="sharmakirana@okicici"
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
              />
            </div>
          </div>

          <div className="flex justify-end pt-sm">
            <button
              type="submit"
              className="px-lg py-sm rounded-md bg-primary text-on-primary font-label text-label-lg"
            >
              Save Settings
            </button>
          </div>
        </section>

        {/* Language, Tax & Team */}
        <div className="xl:col-span-5 flex flex-col gap-xl">
          <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-sm flex flex-col gap-md">
            <div className="flex items-center gap-xs">
              <Globe className="w-5 h-5 text-primary" />
              <h2 className="font-headline text-headline-sm">Language &amp; Billing Preferences</h2>
            </div>

            <div>
              <label className="block font-label text-label-md mb-xs">Interface Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-sm cursor-pointer">
              <input
                type="checkbox"
                checked={taxEnabled}
                onChange={(e) => setTaxEnabled(e.target.checked)}
                className="rounded text-primary"
              />
              <span className="font-body text-body-md">Enable default GST / tax on POS bills</span>
            </label>

            {taxEnabled && (
              <div>
                <label className="block font-label text-label-md mb-xs">Default Tax Rate (%)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
            )}

            <label className="flex items-center gap-sm cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockAlerts}
                onChange={(e) => setLowStockAlerts(e.target.checked)}
                className="rounded text-primary"
              />
              <span className="font-body text-body-md">Show low-stock alerts on Dashboard</span>
            </label>
          </section>

          <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-sm flex flex-col gap-md">
            <div className="flex items-center gap-xs">
              <Users className="w-5 h-5 text-royal-blue" />
              <h2 className="font-headline text-headline-sm">Employee Management</h2>
            </div>
            <div className="divide-y divide-outline-variant">
              {members.map((m) => (
                <div key={m.id} className="py-sm flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {m.user_id.slice(0, 8)}...
                  </span>
                  <span className="px-sm py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm capitalize">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </form>
    </AppShell>
  );
}
