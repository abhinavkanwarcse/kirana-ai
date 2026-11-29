import React from 'react';
import { ShopProvider } from '@/lib/shop-context';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <ShopProvider>{children}</ShopProvider>;
}
