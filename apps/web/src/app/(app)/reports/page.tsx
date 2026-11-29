'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Package, Users } from 'lucide-react';
import { formatINR, calculateProfitMetrics, type Product, type Customer } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

export default function ReportsPage() {
  const { shop, t } = useShop();
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('month');
  const [revenue, setRevenue] = useState(0);
  const [cogs, setCogs] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [bestSellers, setBestSellers] = useState<{ name: string; qty: number; revenue: number }[]>([]);
  const [inventoryCostVal, setInventoryCostVal] = useState(0);
  const [inventoryRetailVal, setInventoryRetailVal] = useState(0);
  const [totalUdhaar, setTotalUdhaar] = useState(0);
  const [creditCustomers, setCreditCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    if (!shop?.id) return;
    const shopId = shop.id;

    async function loadReport() {
      const supabase = createClient();
      const now = new Date();
      let startDate: Date;
      if (period === 'today') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (period === 'week') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      } else {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      const [{ data: salesRows }, { data: expRows }, { data: prodRows }, { data: custRows }] =
        await Promise.all([
          supabase
            .from('sales')
            .select('total_amount, sale_items(product_name, quantity, purchase_price_snapshot, line_total)')
            .eq('shop_id', shopId)
            .gte('created_at', startDate.toISOString()),
          supabase
            .from('expenses')
            .select('amount')
            .eq('shop_id', shopId)
            .gte('expense_date', startDate.toISOString().slice(0, 10)),
          supabase.from('products').select('*').eq('shop_id', shopId).eq('is_active', true),
          supabase
            .from('customers')
            .select('*')
            .eq('shop_id', shopId)
            .gt('credit_balance', 0)
            .order('credit_balance', { ascending: false }),
        ]);

      let rev = 0;
      let cost = 0;
      const agg = new Map<string, { name: string; qty: number; revenue: number }>();

      for (const s of (salesRows ?? []) as {
        total_amount: number;
        sale_items?: {
          product_name: string;
          quantity: number;
          purchase_price_snapshot: number;
          line_total: number;
        }[];
      }[]) {
        rev += Number(s.total_amount || 0);
        for (const it of s.sale_items ?? []) {
          cost += Number(it.purchase_price_snapshot || 0) * Number(it.quantity || 0);
          const prev = agg.get(it.product_name) ?? { name: it.product_name, qty: 0, revenue: 0 };
          prev.qty += Number(it.quantity || 0);
          prev.revenue += Number(it.line_total || 0);
          agg.set(it.product_name, prev);
        }
      }

      const expSum = (expRows ?? []).reduce((a, e) => a + Number(e.amount || 0), 0);

      let costVal = 0;
      let retailVal = 0;
      for (const p of (prodRows ?? []) as Product[]) {
        costVal += Number(p.purchase_price || 0) * Number(p.stock_quantity || 0);
        retailVal += Number(p.selling_price || 0) * Number(p.stock_quantity || 0);
      }

      const udhaarList = (custRows ?? []) as Customer[];
      const udhaarTotal = udhaarList.reduce((a, c) => a + Number(c.credit_balance || 0), 0);

      setRevenue(rev);
      setCogs(cost);
      setExpenses(expSum);
      setBestSellers(Array.from(agg.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8));
      setInventoryCostVal(costVal);
      setInventoryRetailVal(retailVal);
      setCreditCustomers(udhaarList);
      setTotalUdhaar(udhaarTotal);
    }

    loadReport();
  }, [shop?.id, period]);

  const metrics = calculateProfitMetrics({ revenue, cogs, expenses });

  return (
    <AppShell title={t.nav.reports}>
      {/* Period Switcher */}
      <div className="flex items-center gap-xs bg-surface-container-lowest border border-outline-variant p-xs rounded-md w-fit">
        {(['today', 'week', 'month'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            className={`px-md py-xs rounded-sm font-label text-label-md capitalize ${
              period === p ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
            }`}
          >
            {p === 'today' ? 'Today' : p === 'week' ? 'Last 7 Days' : 'This Month'}
          </button>
        ))}
      </div>

      {/* Clear Financial Breakdown: Revenue != Profit */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-md">
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
          <p className="font-label text-label-md text-on-surface-variant">Total Revenue (Sales)</p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-xs">
            {formatINR(metrics.revenue)}
          </p>
        </div>
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
          <p className="font-label text-label-md text-on-surface-variant">Cost of Goods (COGS)</p>
          <p className="font-headline text-headline-md text-on-surface-variant tabular-nums mt-xs">
            {formatINR(metrics.cogs)}
          </p>
        </div>
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
          <p className="font-label text-label-md text-on-surface-variant">Est. Gross Profit</p>
          <p className="font-headline text-headline-md text-primary tabular-nums mt-xs">
            {formatINR(metrics.grossProfit)}
          </p>
          <p className="text-body-sm text-on-surface-variant tabular-nums">{metrics.grossMarginPct}% margin</p>
        </div>
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
          <p className="font-label text-label-md text-on-surface-variant">Operating Expenses</p>
          <p className="font-headline text-headline-md text-saffron tabular-nums mt-xs">
            {formatINR(metrics.expenses)}
          </p>
        </div>
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
          <p className="font-label text-label-md text-on-surface-variant">Est. Net Profit</p>
          <p className="font-headline text-headline-md text-violet tabular-nums mt-xs">
            {formatINR(metrics.netProfit)}
          </p>
          <p className="text-body-sm text-on-surface-variant tabular-nums">{metrics.netMarginPct}% net</p>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl">
        {/* Best-Selling Products */}
        <section className="xl:col-span-6 bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
          <div className="flex items-center gap-xs mb-md">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h2 className="font-headline text-headline-sm">Best-Selling Products</h2>
          </div>
          {bestSellers.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">No sales data for this period.</p>
          ) : (
            <div className="divide-y divide-outline-variant">
              {bestSellers.map((b) => (
                <div key={b.name} className="py-sm flex justify-between">
                  <div>
                    <p className="font-title text-title-md">{b.name}</p>
                    <p className="text-body-sm text-on-surface-variant tabular-nums">{b.qty} units sold</p>
                  </div>
                  <span className="font-title text-title-md text-primary tabular-nums">{formatINR(b.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Inventory Valuation & Credit Report */}
        <div className="xl:col-span-6 flex flex-col gap-xl">
          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
            <div className="flex items-center gap-xs mb-md">
              <Package className="w-5 h-5 text-teal" />
              <h2 className="font-headline text-headline-sm">Inventory Valuation</h2>
            </div>
            <div className="grid grid-cols-2 gap-md">
              <div className="p-md rounded-md bg-surface-container-low">
                <p className="text-label-sm text-on-surface-variant">Stock Cost Value</p>
                <p className="font-headline text-headline-sm tabular-nums">{formatINR(inventoryCostVal)}</p>
              </div>
              <div className="p-md rounded-md bg-primary-container">
                <p className="text-label-sm text-on-primary-container">Potential Retail Value</p>
                <p className="font-headline text-headline-sm text-primary tabular-nums">
                  {formatINR(inventoryRetailVal)}
                </p>
              </div>
            </div>
          </section>

          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm">
            <div className="flex items-center justify-between mb-md">
              <div className="flex items-center gap-xs">
                <Users className="w-5 h-5 text-saffron" />
                <h2 className="font-headline text-headline-sm">Customer Credit Report</h2>
              </div>
              <span className="font-title text-title-md text-saffron tabular-nums">{formatINR(totalUdhaar)}</span>
            </div>
            {creditCustomers.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant">No pending udhaar balances.</p>
            ) : (
              <div className="divide-y divide-outline-variant">
                {creditCustomers.slice(0, 6).map((c) => (
                  <div key={c.id} className="py-xs flex justify-between text-body-sm">
                    <span>{c.name}</span>
                    <span className="font-title text-saffron tabular-nums">
                      {formatINR(Number(c.credit_balance))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
