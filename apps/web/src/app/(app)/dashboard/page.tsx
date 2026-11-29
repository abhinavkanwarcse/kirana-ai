'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ShoppingCart,
  PackagePlus,
  IndianRupee,
  ShoppingBag,
  Receipt,
  TrendingUp,
  AlertTriangle,
  Users,
  Award,
} from 'lucide-react';
import { formatINR, calculateProfitMetrics, type Product, type Sale } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

interface DayBar {
  label: string;
  sales: number;
  profit: number;
}

interface TopProduct {
  name: string;
  qty: number;
  revenue: number;
}

export default function DashboardPage() {
  const { shop, profile, t } = useShop();
  const [chartMode, setChartMode] = useState<'sales' | 'profit'>('sales');
  const [todaySales, setTodaySales] = useState(0);
  const [todayOrders, setTodayOrders] = useState(0);
  const [todayExpenses, setTodayExpenses] = useState(0);
  const [todayCogs, setTodayCogs] = useState(0);
  const [weeklyTotal, setWeeklyTotal] = useState(0);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [totalUdhaar, setTotalUdhaar] = useState(0);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [weekBars, setWeekBars] = useState<DayBar[]>([]);

  useEffect(() => {
    if (!shop?.id) return;
    const shopId = shop.id;

    async function loadDashboard() {
      const supabase = createClient();
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const todayDateStr = now.toISOString().slice(0, 10);

      const [
        { data: monthSales },
        { data: expensesRows },
        { data: productsRows },
        { data: customersRows },
      ] = await Promise.all([
        supabase
          .from('sales')
          .select('*, sale_items(product_name, quantity, purchase_price_snapshot, line_total)')
          .eq('shop_id', shopId)
          .gte('created_at', startOfMonth)
          .order('created_at', { ascending: false }),
        supabase
          .from('expenses')
          .select('amount, expense_date')
          .eq('shop_id', shopId)
          .gte('expense_date', startOfWeek.toISOString().slice(0, 10)),
        supabase
          .from('products')
          .select('*')
          .eq('shop_id', shopId)
          .eq('is_active', true)
          .order('stock_quantity', { ascending: true }),
        supabase.from('customers').select('credit_balance').eq('shop_id', shopId),
      ]);

      const salesList = (monthSales ?? []) as (Sale & {
        sale_items?: {
          product_name: string;
          quantity: number;
          purchase_price_snapshot: number;
          line_total: number;
        }[];
      })[];

      let tSales = 0;
      let tOrders = 0;
      let tCogs = 0;
      let wTotal = 0;
      let mTotal = 0;

      const dayBuckets = new Map<string, { label: string; sales: number; profit: number }>();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label =
          i === 0
            ? 'Today'
            : d.toLocaleDateString('en-IN', { weekday: 'short' });
        dayBuckets.set(key, { label, sales: 0, profit: 0 });
      }

      const productAgg = new Map<string, TopProduct>();

      for (const s of salesList) {
        const amt = Number(s.total_amount || 0);
        mTotal += amt;
        const saleDay = s.created_at.slice(0, 10);
        let saleCogs = 0;

        for (const item of s.sale_items ?? []) {
          const itemCogs = Number(item.purchase_price_snapshot || 0) * Number(item.quantity || 0);
          saleCogs += itemCogs;
          const prev = productAgg.get(item.product_name) ?? {
            name: item.product_name,
            qty: 0,
            revenue: 0,
          };
          prev.qty += Number(item.quantity || 0);
          prev.revenue += Number(item.line_total || 0);
          productAgg.set(item.product_name, prev);
        }

        if (s.created_at >= startOfToday) {
          tSales += amt;
          tOrders += 1;
          tCogs += saleCogs;
        }

        const bucket = dayBuckets.get(saleDay);
        if (bucket) {
          bucket.sales += amt;
          bucket.profit += amt - saleCogs;
          wTotal += amt;
        }
      }

      const tExp = (expensesRows ?? [])
        .filter((e) => e.expense_date === todayDateStr)
        .reduce((acc, e) => acc + Number(e.amount || 0), 0);

      const lowStock = ((productsRows ?? []) as Product[]).filter(
        (p) => Number(p.stock_quantity) <= Number(p.low_stock_threshold)
      );

      const udhaarSum = (customersRows ?? []).reduce(
        (acc, c) => acc + Number(c.credit_balance || 0),
        0
      );

      setTodaySales(tSales);
      setTodayOrders(tOrders);
      setTodayExpenses(tExp);
      setTodayCogs(tCogs);
      setWeeklyTotal(wTotal);
      setMonthlyTotal(mTotal);
      setTotalUdhaar(udhaarSum);
      setRecentSales(salesList.slice(0, 6));
      setLowStockProducts(lowStock.slice(0, 5));
      setTopProducts(
        Array.from(productAgg.values())
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 4)
      );
      setWeekBars(Array.from(dayBuckets.values()));
    }

    loadDashboard();
  }, [shop?.id]);

  const profit = calculateProfitMetrics({
    revenue: todaySales,
    cogs: todayCogs,
    expenses: todayExpenses,
  });

  const maxBarValue = Math.max(
    1,
    ...weekBars.map((b) => (chartMode === 'sales' ? b.sales : Math.max(0, b.profit)))
  );

  const barColors = [
    'bg-teal/75',
    'bg-royal-blue/80',
    'bg-saffron/75',
    'bg-violet/80',
    'bg-teal',
    'bg-fresh-green',
    'bg-primary',
  ];

  return (
    <AppShell title={t.nav.dashboard}>
      {/* Hero Store Banner & Quick Actions */}
      <section className="bg-gradient-to-r from-sidebar via-sidebar-hover to-primary text-on-primary rounded-xl p-lg lg:p-xl shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-lg">
        <div className="flex flex-col gap-xs">
          <div className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-sidebar text-on-sidebar font-label text-label-sm w-fit">
            <Sparkles className="w-3.5 h-3.5 text-sidebar-muted" />
            <span>
              {lowStockProducts.length > 0
                ? `${lowStockProducts.length} items need restocking`
                : 'Inventory levels look healthy today'}
            </span>
          </div>
          <h2 className="font-headline text-headline-md text-on-primary mt-xs">
            Namaste {profile?.full_name || 'Shopkeeper'} — {shop?.name}
          </h2>
          <p className="font-body text-body-md text-primary-container">
            Monthly sales: <strong className="tabular-nums">{formatINR(monthlyTotal)}</strong> •
            Pending Udhaar: <strong className="tabular-nums">{formatINR(totalUdhaar)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-sm shrink-0">
          <Link
            href="/billing"
            className="inline-flex items-center justify-center gap-sm px-lg py-sm rounded-md bg-surface-container-lowest text-primary hover:bg-primary-container transition-colors duration-state-change shadow-sm font-label text-label-lg"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{t.actions.newBill}</span>
          </Link>
          <Link
            href="/inventory"
            className="inline-flex items-center justify-center gap-sm px-md py-sm rounded-md bg-sidebar text-on-sidebar border border-primary-container/30 hover:bg-sidebar-hover transition-colors duration-state-change font-label text-label-lg"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{t.actions.addStock}</span>
          </Link>
          <Link
            href="/assistant"
            className="inline-flex items-center justify-center gap-sm px-md py-sm rounded-md bg-violet-container text-on-violet-container hover:bg-surface-container-lowest transition-colors duration-state-change font-label text-label-lg"
          >
            <Sparkles className="w-4 h-4 text-violet" />
            <span>{t.actions.askAi}</span>
          </Link>
        </div>
      </section>

      {/* Top 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-lg items-stretch">
        <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-sm">
            <div>
              <p className="font-title text-title-md text-on-surface-variant">{t.dashboard.todaysSales}</p>
              <p className="font-headline text-headline-lg text-on-surface tabular-nums mt-xs">
                {formatINR(todaySales)}
              </p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-primary shrink-0">
              <IndianRupee className="w-5 h-5" />
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            Week: {formatINR(weeklyTotal)}
          </p>
        </article>

        <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-sm">
            <div>
              <p className="font-title text-title-md text-on-surface-variant">{t.dashboard.ordersToday}</p>
              <p className="font-headline text-headline-lg text-royal-blue tabular-nums mt-xs">
                {todayOrders}
              </p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-royal-blue-container text-royal-blue shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            Avg {todayOrders > 0 ? formatINR(todaySales / todayOrders) : '₹0'} / bill
          </p>
        </article>

        <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-sm">
            <div>
              <p className="font-title text-title-md text-on-surface-variant">{t.dashboard.totalExpenses}</p>
              <p className="font-headline text-headline-lg text-saffron tabular-nums mt-xs">
                {formatINR(todayExpenses)}
              </p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-saffron-container text-saffron shrink-0">
              <Receipt className="w-5 h-5" />
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">Today&apos;s recorded expenses</p>
        </article>

        <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-sm">
            <div>
              <p className="font-title text-title-md text-on-surface-variant">Est. Net Profit</p>
              <p className="font-headline text-headline-lg text-violet tabular-nums mt-xs">
                {formatINR(profit.netProfit)}
              </p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-violet-container text-violet shrink-0">
              <TrendingUp className="w-5 h-5" />
            </span>
          </div>
          <div className="flex items-center gap-xs">
            <span className="inline-flex items-center px-sm py-xs rounded-full bg-teal-container text-on-teal-container font-label text-label-sm tabular-nums">
              Gross {formatINR(profit.grossProfit)}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {profit.netMarginPct}% net
            </span>
          </div>
        </article>
      </section>

      {/* Main 12-Column Analytics & Operations Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
        {/* Left 8 Columns */}
        <div className="xl:col-span-8 flex flex-col gap-xl">
          {/* Weekly Sales Bar Chart */}
          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col gap-lg">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">{t.dashboard.weeklySales}</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Total last 7 days: <strong className="text-on-surface tabular-nums">{formatINR(weeklyTotal)}</strong>
                </p>
              </div>
              <div className="flex items-center gap-xs bg-surface-container-low p-xs rounded-md">
                <button
                  type="button"
                  onClick={() => setChartMode('sales')}
                  className={`px-md py-xs rounded-sm font-label text-label-md ${
                    chartMode === 'sales' ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  Sales
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('profit')}
                  className={`px-md py-xs rounded-sm font-label text-label-md ${
                    chartMode === 'profit' ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  Gross Profit
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-sm sm:gap-md items-end h-52 pt-lg border-b border-outline-variant pb-sm">
              {weekBars.map((bar, idx) => {
                const val = chartMode === 'sales' ? bar.sales : Math.max(0, bar.profit);
                const pct = Math.max(6, Math.round((val / maxBarValue) * 100));
                return (
                  <div key={bar.label + idx} className="flex flex-col items-center gap-xs h-full justify-end">
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {val > 0 ? formatINR(val) : '₹0'}
                    </span>
                    <div
                      className={`w-full max-w-[40px] ${barColors[idx % barColors.length]} rounded-t-md transition-all`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-7 gap-sm sm:gap-md text-center">
              {weekBars.map((bar, idx) => (
                <span
                  key={bar.label + idx}
                  className={`font-label text-label-md ${
                    idx === weekBars.length - 1 ? 'text-primary font-semibold' : 'text-on-surface-variant'
                  }`}
                >
                  {bar.label}
                </span>
              ))}
            </div>
          </section>

          {/* Recent Transactions */}
          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden">
            <div className="px-lg py-md border-b border-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-on-surface">{t.dashboard.recentTransactions}</h2>
              <Link href="/billing" className="font-label text-label-md text-primary hover:underline">
                View all bills
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low">
                    <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Bill ID</th>
                    <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Payment</th>
                    <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Status</th>
                    <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {recentSales.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-lg py-xl text-center font-body text-body-md text-on-surface-variant">
                        No bills recorded yet. Create your first bill in Billing / POS.
                      </td>
                    </tr>
                  ) : (
                    recentSales.map((s) => (
                      <tr key={s.id} className="hover:bg-surface-container-low/60">
                        <td className="px-lg py-md font-mono text-mono-sm text-on-surface">{s.invoice_number}</td>
                        <td className="px-lg py-md font-label text-label-md uppercase text-on-surface-variant">
                          {s.payment_method}
                        </td>
                        <td className="px-lg py-md">
                          <span
                            className={`px-sm py-xs rounded-full font-label text-label-sm ${
                              s.payment_status === 'paid'
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-saffron-container text-on-saffron-container'
                            }`}
                          >
                            {s.payment_status}
                          </span>
                        </td>
                        <td className="px-lg py-md font-title text-title-md text-on-surface text-right tabular-nums">
                          {formatINR(Number(s.total_amount))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right 4 Columns */}
        <div className="xl:col-span-4 flex flex-col gap-xl">
          {/* Low Stock Alerts */}
          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col gap-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-xs">
                <AlertTriangle className="w-5 h-5 text-warning" />
                <h2 className="font-headline text-headline-sm text-on-surface">{t.dashboard.lowStockAlerts}</h2>
              </div>
              <Link href="/inventory" className="font-label text-label-sm text-primary hover:underline">
                Manage
              </Link>
            </div>
            {lowStockProducts.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">All products are well stocked.</p>
            ) : (
              <div className="flex flex-col gap-sm">
                {lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-sm rounded-md bg-surface-container-low border border-outline-variant"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">{p.name}</p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Min {p.low_stock_threshold} {p.unit}
                      </p>
                    </div>
                    <span
                      className={`px-sm py-xs rounded-full font-label text-label-sm tabular-nums ${
                        Number(p.stock_quantity) === 0
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {p.stock_quantity} {p.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Top Selling Products */}
          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col gap-md">
            <div className="flex items-center gap-xs">
              <Award className="w-5 h-5 text-primary" />
              <h2 className="font-headline text-headline-sm text-on-surface">Top Selling Products</h2>
            </div>
            {topProducts.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">Sales rankings will appear after your first bill.</p>
            ) : (
              <div className="flex flex-col gap-sm">
                {topProducts.map((tp) => (
                  <div key={tp.name} className="flex items-center justify-between">
                    <div>
                      <p className="font-title text-title-md text-on-surface">{tp.name}</p>
                      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">{tp.qty} sold</p>
                    </div>
                    <span className="font-title text-title-md text-primary tabular-nums">{formatINR(tp.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Outstanding Customer Credit */}
          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex flex-col gap-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-xs">
                <Users className="w-5 h-5 text-saffron" />
                <h2 className="font-headline text-headline-sm text-on-surface">Udhaar Receivable</h2>
              </div>
              <Link href="/udhaar" className="font-label text-label-sm text-primary hover:underline">
                Open Ledger
              </Link>
            </div>
            <p className="font-headline text-headline-lg text-saffron tabular-nums">{formatINR(totalUdhaar)}</p>
            <p className="font-body text-body-sm text-on-surface-variant">
              Total outstanding customer credit across your shop.
            </p>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
