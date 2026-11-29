import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter, useSegments } from 'expo-router';
import type { LanguageCode, Profile, Shop, ShopSettings } from '@kirana/shared';
import { getTranslations, type TranslationKeys } from '@kirana/shared';
import { supabase } from './supabase';

interface MobileShopContextValue {
  loading: boolean;
  userId: string | null;
  profile: Profile | null;
  shop: Shop | null;
  settings: ShopSettings | null;
  language: LanguageCode;
  t: TranslationKeys;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  refreshShop: () => Promise<void>;
  signOut: () => Promise<void>;
}

const MobileShopContext = createContext<MobileShopContextValue | undefined>(undefined);

export function MobileShopProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [language, setLanguageState] = useState<LanguageCode>('en');

  const loadContext = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const inAuthGroup = segments[0] === '(auth)';

      if (!user) {
        setUserId(null);
        setProfile(null);
        setShop(null);
        if (!inAuthGroup) {
          router.replace('/(auth)/login');
        }
        return;
      }

      setUserId(user.id);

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
        setShop(null);
        router.replace('/(auth)/onboarding');
        return;
      }

      const [{ data: shopRow }, { data: settingsRow }] = await Promise.all([
        supabase.from('shops').select('*').eq('id', memberRow.shop_id).single(),
        supabase.from('shop_settings').select('*').eq('shop_id', memberRow.shop_id).maybeSingle(),
      ]);

      if (shopRow) setShop(shopRow as Shop);
      if (settingsRow) setSettings(settingsRow as ShopSettings);

      if (inAuthGroup) {
        router.replace('/(tabs)');
      }
    } finally {
      setLoading(false);
    }
  }, [router, segments]);

  useEffect(() => {
    loadContext();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      loadContext();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [loadContext]);

  const setLanguage = async (lang: LanguageCode) => {
    setLanguageState(lang);
    if (!userId) return;
    await supabase.from('profiles').update({ preferred_language: lang }).eq('id', userId);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    router.replace('/(auth)/login');
  };

  return (
    <MobileShopContext.Provider
      value={{
        loading,
        userId,
        profile,
        shop,
        settings,
        language,
        t: getTranslations(language),
        setLanguage,
        refreshShop: loadContext,
        signOut,
      }}
    >
      {children}
    </MobileShopContext.Provider>
  );
}

export function useMobileShop() {
  const ctx = useContext(MobileShopContext);
  if (!ctx) throw new Error('useMobileShop must be used inside MobileShopProvider');
  return ctx;
}
