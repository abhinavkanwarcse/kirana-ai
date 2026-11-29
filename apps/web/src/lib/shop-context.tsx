'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { LanguageCode, Profile, Shop, ShopSettings } from '@kirana/shared';
import { getTranslations, type TranslationKeys } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';

interface ShopContextValue {
  loading: boolean;
  userId: string | null;
  userEmail: string | null;
  profile: Profile | null;
  shop: Shop | null;
  settings: ShopSettings | null;
  language: LanguageCode;
  t: TranslationKeys;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  refreshShop: () => Promise<void>;
}

const ShopContext = createContext<ShopContextValue | undefined>(undefined);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [language, setLanguageState] = useState<LanguageCode>('en');

  const loadContext = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (prof) {
        setProfile(prof as Profile);
        if (prof.preferred_language) {
          setLanguageState(prof.preferred_language as LanguageCode);
        }
      }

      const { data: memberRow } = await supabase
        .from('shop_members')
        .select('shop_id')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (!memberRow?.shop_id) {
        router.push('/onboarding');
        return;
      }

      const [{ data: shopRow }, { data: settingsRow }] = await Promise.all([
        supabase.from('shops').select('*').eq('id', memberRow.shop_id).single(),
        supabase.from('shop_settings').select('*').eq('shop_id', memberRow.shop_id).maybeSingle(),
      ]);

      if (shopRow) setShop(shopRow as Shop);
      if (settingsRow) {
        setSettings(settingsRow as ShopSettings);
        if (!prof?.preferred_language && settingsRow.default_language) {
          setLanguageState(settingsRow.default_language as LanguageCode);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const setLanguage = async (lang: LanguageCode) => {
    setLanguageState(lang);
    if (!userId) return;
    const supabase = createClient();
    await supabase.from('profiles').update({ preferred_language: lang }).eq('id', userId);
  };

  return (
    <ShopContext.Provider
      value={{
        loading,
        userId,
        userEmail,
        profile,
        shop,
        settings,
        language,
        t: getTranslations(language),
        setLanguage,
        refreshShop: loadContext,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error('useShop must be used inside ShopProvider');
  }
  return ctx;
}
