'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  BookOpen,
  Receipt,
  BarChart3,
  Sparkles,
  Settings,
  Store,
  Menu,
  X,
  Search,
  Globe,
  Check,
  ChevronDown,
  Bell,
  LogOut,
  Loader2,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { KiranaLogo } from '@/components/KiranaLogo';

interface AppShellProps {
  title: string;
  children: React.ReactNode;
  onGlobalSearch?: (query: string) => void;
}

export function AppShell({ title, children, onGlobalSearch }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, shop, profile, userEmail, language, setLanguage, t } = useShop();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const navItems = [
    { href: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { href: '/billing', label: t.nav.billing, icon: ShoppingCart },
    { href: '/inventory', label: t.nav.inventory, icon: Package },
    { href: '/customers', label: t.nav.customers, icon: Users },
    { href: '/udhaar', label: t.nav.udhaar, icon: BookOpen },
    { href: '/expenses', label: t.nav.expenses, icon: Receipt },
    { href: '/reports', label: t.nav.reports, icon: BarChart3 },
    { href: '/assistant', label: t.nav.aiAssistant, icon: Sparkles },
    { href: '/settings', label: t.nav.settings, icon: Settings },
  ];

  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const todayLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-md">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="font-label text-label-md text-on-surface-variant">Loading {t.appName}...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface">
      {/* Persistent Emerald Sidebar */}
      <aside className="w-full lg:w-60 shrink-0 bg-sidebar text-on-sidebar flex flex-col justify-between lg:sticky lg:top-0 lg:h-screen">
        <div>
          <div className="px-lg py-lg border-b border-on-sidebar/10 flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-sm">
              <KiranaLogo size={36} />
              <div>
                <p className="font-headline text-title-lg text-on-sidebar leading-tight">{t.appName}</p>
                <p className="font-body text-body-sm text-sidebar-muted">Smart Shop OS</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden p-sm rounded-md border border-on-sidebar/20 text-on-sidebar"
              aria-label="Toggle navigation"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav
            aria-label="Main navigation"
            className={`p-md ${mobileNavOpen ? 'flex' : 'hidden'} lg:flex flex-col gap-xs`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center gap-md px-md py-sm rounded-md font-label text-label-lg transition-colors duration-state-change ${
                    active
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-on-sidebar'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Store Info Footer */}
        <div className="p-md border-t border-on-sidebar/10 hidden lg:block">
          <div className="p-md rounded-md bg-sidebar-hover flex items-center gap-sm">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-fresh-green text-on-primary shrink-0">
              <Store className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="font-title text-title-md text-on-sidebar truncate">
                {shop?.name ?? 'My Kirana Store'}
              </p>
              <p className="font-body text-body-sm text-sidebar-muted truncate">
                {shop?.city ?? 'India'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="bg-surface-container-lowest border-b border-outline-variant px-lg lg:px-xl py-md flex flex-wrap items-center justify-between gap-md sticky top-0 z-20">
          <div className="flex items-center gap-md">
            <h1 className="font-headline text-headline-md text-on-surface">{title}</h1>
            <span className="hidden sm:inline-flex items-center gap-xs px-sm py-xs rounded-full bg-surface-container-low text-on-surface-variant font-label text-label-md">
              {todayLabel}
            </span>
          </div>

          <div className="flex items-center gap-sm sm:gap-md flex-1 sm:flex-initial justify-end">
            {/* Search */}
            <label className="relative hidden md:flex items-center w-64">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => {
                  setSearchValue(e.target.value);
                  onGlobalSearch?.(e.target.value);
                }}
                placeholder="Search bills, items, udhaar..."
                className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-muted-text font-body text-body-md focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
              />
            </label>

            {/* 9-Language Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                className="inline-flex items-center gap-xs px-md py-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface hover:bg-surface-container font-label text-label-md transition-colors duration-state-change"
              >
                <Globe className="w-4 h-4 text-primary" />
                <span>{currentLang.nativeName}</span>
                <ChevronDown className="w-4 h-4 text-on-surface-variant" />
              </button>

              {langMenuOpen && (
                <div className="absolute right-0 mt-sm w-64 bg-surface-container-lowest rounded-lg border border-outline-variant shadow-lg p-sm z-30">
                  <p className="px-sm py-xs font-label text-label-sm text-on-surface-variant">
                    Select Shop Language (9)
                  </p>
                  <div className="grid grid-cols-2 gap-xs mt-xs">
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          setLanguage(l.code);
                          setLangMenuOpen(false);
                        }}
                        className={`flex items-center justify-between px-sm py-sm rounded-md font-label text-label-md ${
                          l.code === language
                            ? 'bg-primary-container text-on-primary-container'
                            : 'hover:bg-surface-container-low text-on-surface'
                        }`}
                      >
                        <span>{l.nativeName}</span>
                        {l.code === language && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications */}
            <Link
              href="/inventory"
              aria-label="Low stock alerts"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-state-change"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-error" />
            </Link>

            {/* Profile & Logout */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-sm px-sm py-xs rounded-full border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low transition-colors duration-state-change"
              >
                <span className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-sm">
                  {(profile?.full_name?.[0] ?? userEmail?.[0] ?? 'K').toUpperCase()}
                </span>
                <span className="hidden sm:inline font-label text-label-md text-on-surface">
                  {profile?.full_name || 'Owner'}
                </span>
                <ChevronDown className="w-4 h-4 text-on-surface-variant" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-sm w-48 bg-surface-container-lowest rounded-lg border border-outline-variant shadow-lg p-xs z-30">
                  <Link
                    href="/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-sm px-md py-sm rounded-md hover:bg-surface-container-low font-label text-label-md text-on-surface"
                  >
                    <Settings className="w-4 h-4" />
                    <span>{t.nav.settings}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-sm px-md py-sm rounded-md hover:bg-error-container text-error font-label text-label-md"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.auth.logout}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="p-lg lg:p-xl flex flex-col gap-xl max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
