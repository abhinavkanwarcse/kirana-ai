'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Printer,
  ShoppingCart,
  Receipt,
  X,
} from 'lucide-react';
import {
  formatINR,
  addMoney,
  subtractMoney,
  multiplyMoney,
  type Product,
  type ProductCategory,
  type Customer,
  type Sale,
  type PaymentMethod,
} from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';
import { UpiQrCode } from '@/components/UpiQrCode';

interface CartItem {
  product: Product;
  quantity: number;
}

interface InvoicePreview {
  invoiceNumber: string;
  date: string;
  customerName: string;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

export default function BillingPOSPage() {
  const { shop, settings, t } = useShop();
  const [tab, setTab] = useState<'pos' | 'history'>('pos');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [salesHistory, setSalesHistory] = useState<Sale[]>([]);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [discount, setDiscount] = useState('0');
  const [taxRate, setTaxRate] = useState('0');
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<InvoicePreview | null>(null);

  const loadPOSData = useCallback(async () => {
    if (!shop?.id) return;
    const supabase = createClient();
    const [{ data: prodRows }, { data: catRows }, { data: custRows }, { data: saleRows }] =
      await Promise.all([
        supabase.from('products').select('*').eq('shop_id', shop.id).eq('is_active', true).order('name'),
        supabase.from('product_categories').select('*').eq('shop_id', shop.id).order('name'),
        supabase.from('customers').select('*').eq('shop_id', shop.id).order('name'),
        supabase
          .from('sales')
          .select('*')
          .eq('shop_id', shop.id)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);
    setProducts((prodRows ?? []) as Product[]);
    setCategories((catRows ?? []) as ProductCategory[]);
    setCustomers((custRows ?? []) as Customer[]);
    setSalesHistory((saleRows ?? []) as Sale[]);
  }, [shop?.id]);

  useEffect(() => {
    loadPOSData();
  }, [loadPOSData]);

  useEffect(() => {
    if (settings?.tax_enabled) {
      setTaxRate(String(settings.default_tax_rate ?? 0));
    }
  }, [settings]);

  function addToCart(product: Product) {
    setError(null);
    if (Number(product.stock_quantity) <= 0) {
      setError(`${product.name} is out of stock.`);
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const nextQty = prev[idx].quantity + 1;
        if (nextQty > Number(product.stock_quantity)) {
          setError(`Only ${product.stock_quantity} ${product.unit} available for ${product.name}.`);
          return prev;
        }
        return prev.map((item, i) => (i === idx ? { ...item, quantity: nextQty } : item));
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function updateQty(productId: string, delta: number) {
    setError(null);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (next > Number(item.product.stock_quantity)) {
            setError(`Only ${item.product.stock_quantity} ${item.product.unit} available.`);
            return item;
          }
          return { ...item, quantity: next };
        })
        .filter((x): x is CartItem => x !== null)
    );
  }

  const subtotal = cart.reduce(
    (sum, item) => addMoney(sum, multiplyMoney(Number(item.product.selling_price), item.quantity)),
    0
  );
  const discountNum = Math.max(0, Number(discount) || 0);
  const taxNum = Math.round((Math.max(0, subtractMoney(subtotal, discountNum)) * (Number(taxRate) || 0)) / 100 * 100) / 100;
  const finalTotal = Math.max(0, addMoney(subtractMoney(subtotal, discountNum), taxNum));

  async function handleCompleteSale() {
    if (!shop?.id || cart.length === 0) return;
    if (paymentMethod === 'udhaar' && !selectedCustomerId) {
      setError('Please select a customer for an Udhaar (credit) bill.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error: rpcErr } = await supabase.rpc('complete_sale', {
        p_shop_id: shop.id,
        p_customer_id: selectedCustomerId || null,
        p_payment_method: paymentMethod,
        p_discount_amount: discountNum,
        p_tax_amount: taxNum,
        p_idempotency_key: idempotencyKey,
        p_items: cart.map((c) => ({ product_id: c.product.id, quantity: c.quantity })),
      });

      if (rpcErr) {
        setError(rpcErr.message);
        return;
      }

      const res = data as { invoice_number?: string; total_amount?: number; duplicate?: boolean };
      const custName =
        customers.find((c) => c.id === selectedCustomerId)?.name ?? 'Walk-in Customer';

      setInvoice({
        invoiceNumber: res.invoice_number ?? 'INV',
        date: new Date().toLocaleString('en-IN'),
        customerName: custName,
        paymentMethod,
        items: [...cart],
        subtotal,
        discount: discountNum,
        tax: taxNum,
        total: Number(res.total_amount ?? finalTotal),
      });

      setCart([]);
      setDiscount('0');
      setSelectedCustomerId('');
      setIdempotencyKey(crypto.randomUUID());
      loadPOSData();
    } finally {
      setSubmitting(false);
    }
  }

  const filteredProducts = products.filter((p) => {
    const q = search.toLowerCase().trim();
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.barcode ?? '').toLowerCase().includes(q) ||
      (p.sku ?? '').toLowerCase().includes(q);
    const matchCat = selectedCategory === 'all' || p.category_id === selectedCategory;
    return matchQ && matchCat;
  });

  return (
    <AppShell title={t.nav.billing} onGlobalSearch={setSearch}>
      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-sm">
        <button
          type="button"
          onClick={() => setTab('pos')}
          className={`inline-flex items-center gap-xs px-md py-sm rounded-md font-label text-label-md ${
            tab === 'pos'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>POS Counter</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-xs px-md py-sm rounded-md font-label text-label-md ${
            tab === 'history'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Sales History ({salesHistory.length})</span>
        </button>
      </div>

      {tab === 'pos' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
          {/* Left 7 Columns: Product Search & Grid */}
          <div className="xl:col-span-7 flex flex-col gap-md">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && search.trim()) {
                    const exactBarcode = products.find(
                      (p) => p.barcode?.toLowerCase() === search.trim().toLowerCase()
                    );
                    if (exactBarcode) {
                      addToCart(exactBarcode);
                      setSearch('');
                    }
                  }
                }}
                placeholder="Search item name or scan barcode + Enter..."
                className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md focus:border-primary outline-none"
              />
            </div>

            <div className="flex items-center gap-xs overflow-x-auto pb-xs">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-md py-xs rounded-full font-label text-label-md shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest border border-outline-variant text-on-surface'
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.id)}
                  className={`px-md py-xs rounded-full font-label text-label-md shrink-0 ${
                    selectedCategory === c.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest border border-outline-variant text-on-surface'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-md">
              {filteredProducts.map((p) => {
                const out = Number(p.stock_quantity) <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={out}
                    onClick={() => addToCart(p)}
                    className={`text-left bg-surface-container-lowest rounded-lg border border-outline-variant p-md shadow-sm hover:border-primary transition-colors flex flex-col justify-between gap-sm ${
                      out ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <div>
                      <h3 className="font-title text-title-md text-on-surface line-clamp-2">{p.name}</h3>
                      <p className="font-body text-body-sm text-on-surface-variant mt-xs tabular-nums">
                        {p.stock_quantity} {p.unit} left
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-xs">
                      <span className="font-headline text-title-lg text-primary tabular-nums">
                        {formatINR(Number(p.selling_price))}
                      </span>
                      <span className="px-sm py-xs rounded-md bg-primary-container text-on-primary-container font-label text-label-sm">
                        + Add
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 Columns: Current Bill */}
          <div className="xl:col-span-5 bg-surface-container-lowest rounded-xl border border-outline-variant p-lg shadow-sm flex flex-col gap-md sticky top-24">
            <div className="flex items-center justify-between border-b border-outline-variant pb-md">
              <h2 className="font-headline text-headline-sm text-on-surface">Current Bill</h2>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {cart.reduce((s, i) => s + i.quantity, 0)} items
              </span>
            </div>

            {error && (
              <div className="p-sm rounded-md bg-error-container text-on-error-container font-body text-body-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block font-label text-label-sm text-on-surface-variant mb-xs">
                Customer (Required for Udhaar)
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant font-body text-body-md"
              >
                <option value="">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Cart Items */}
            <div className="max-h-64 overflow-y-auto divide-y divide-outline-variant">
              {cart.length === 0 ? (
                <p className="py-lg text-center font-body text-body-sm text-on-surface-variant">
                  Tap products on the left to add them to the bill.
                </p>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="py-sm flex items-center justify-between gap-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-title text-title-md text-on-surface truncate">{item.product.name}</p>
                      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {formatINR(Number(item.product.selling_price))} × {item.quantity}
                      </p>
                    </div>
                    <div className="inline-flex items-center border border-outline-variant rounded-md bg-surface-container-low">
                      <button
                        type="button"
                        onClick={() => updateQty(item.product.id, -1)}
                        className="p-xs hover:text-primary"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-sm font-label text-label-md tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.product.id, 1)}
                        className="p-xs hover:text-primary"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-title text-title-md tabular-nums w-20 text-right">
                      {formatINR(multiplyMoney(Number(item.product.selling_price), item.quantity))}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, -item.quantity)}
                      className="text-error p-xs"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Discount & Tax */}
            <div className="grid grid-cols-2 gap-sm border-t border-outline-variant pt-md">
              <div>
                <label className="block font-label text-label-sm text-on-surface-variant mb-xs">Discount (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full px-sm py-xs rounded-md bg-surface-container-low border border-outline-variant tabular-nums"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm text-on-surface-variant mb-xs">Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-full px-sm py-xs rounded-md bg-surface-container-low border border-outline-variant tabular-nums"
                />
              </div>
            </div>

            {/* Totals */}
            <div className="flex flex-col gap-xs text-body-sm border-t border-outline-variant pt-md">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="tabular-nums">{formatINR(subtotal)}</span>
              </div>
              {discountNum > 0 && (
                <div className="flex justify-between text-success">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatINR(discountNum)}</span>
                </div>
              )}
              {taxNum > 0 && (
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Tax</span>
                  <span className="tabular-nums">{formatINR(taxNum)}</span>
                </div>
              )}
              <div className="flex justify-between font-headline text-headline-sm text-on-surface pt-xs border-t border-outline-variant">
                <span>Total</span>
                <span className="text-primary tabular-nums">{formatINR(finalTotal)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="grid grid-cols-3 gap-xs">
              {(['upi', 'cash', 'udhaar'] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`py-sm rounded-md font-label text-label-md uppercase border ${
                    paymentMethod === method
                      ? 'border-2 border-primary bg-primary-container text-on-primary-container'
                      : 'border-outline-variant bg-surface-container-low text-on-surface'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>

            {/* Dynamic UPI QR Code */}
            {paymentMethod === 'upi' && cart.length > 0 && finalTotal > 0 && (
              shop?.upi_id ? (
                <UpiQrCode
                  upiId={shop.upi_id}
                  shopName={shop.name}
                  amount={finalTotal}
                  note={`Bill at ${shop.name}`}
                />
              ) : (
                <div className="p-sm rounded-md bg-royal-blue-container text-on-royal-blue-container font-body text-body-sm text-center">
                  Add your Shop UPI ID in{' '}
                  <Link href="/settings" className="font-label underline">
                    Settings
                  </Link>{' '}
                  to display a live UPI QR code at checkout.
                </div>
              )
            )}

            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={handleCompleteSale}
              className="w-full inline-flex items-center justify-center gap-sm px-lg py-md rounded-md bg-primary text-on-primary hover:bg-secondary font-label text-label-lg disabled:opacity-50 tabular-nums"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {submitting ? 'Completing...' : `${t.actions.completeSale} • ${formatINR(finalTotal)}`}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <section className="bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Invoice</th>
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Date</th>
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Method</th>
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Status</th>
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {salesHistory.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-container-low/50">
                    <td className="px-lg py-md font-mono text-mono-sm">{s.invoice_number}</td>
                    <td className="px-lg py-md font-body text-body-sm text-on-surface-variant">
                      {new Date(s.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="px-lg py-md font-label text-label-md uppercase">{s.payment_method}</td>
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
                    <td className="px-lg py-md font-title text-title-md text-right tabular-nums">
                      {formatINR(Number(s.total_amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Printable Invoice Modal */}
      {invoice && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-lg">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <div className="flex items-center justify-between mb-md print:hidden">
              <span className="px-sm py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                Sale Completed
              </span>
              <button type="button" onClick={() => setInvoice(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border-b border-outline-variant pb-md text-center">
              <h2 className="font-headline text-headline-sm text-on-surface">{shop?.name}</h2>
              <p className="font-body text-body-sm text-on-surface-variant">{shop?.address || shop?.city}</p>
              <p className="font-mono text-mono-sm mt-xs">{invoice.invoiceNumber}</p>
              <p className="font-body text-body-sm text-on-surface-variant">{invoice.date}</p>
            </div>

            <div className="py-md border-b border-outline-variant flex justify-between text-body-sm">
              <span>Customer: {invoice.customerName}</span>
              <span className="uppercase font-label">{invoice.paymentMethod}</span>
            </div>

            <div className="py-md divide-y divide-outline-variant">
              {invoice.items.map((item) => (
                <div key={item.product.id} className="py-xs flex justify-between text-body-sm">
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="tabular-nums">
                    {formatINR(multiplyMoney(Number(item.product.selling_price), item.quantity))}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-md border-t border-outline-variant flex justify-between font-headline text-headline-sm">
              <span>Grand Total</span>
              <span className="text-primary tabular-nums">{formatINR(invoice.total)}</span>
            </div>

            {invoice.paymentMethod === 'upi' && shop?.upi_id && invoice.total > 0 && (
              <div className="mt-md">
                <UpiQrCode
                  upiId={shop.upi_id}
                  shopName={shop.name}
                  amount={invoice.total}
                  note={`Invoice ${invoice.invoiceNumber}`}
                  size={128}
                />
              </div>
            )}

            <div className="mt-lg flex justify-end gap-sm print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-xs px-md py-sm rounded-md bg-primary text-on-primary font-label text-label-md"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
