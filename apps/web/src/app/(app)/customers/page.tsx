'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Users, Phone, MapPin, Edit3, Eye, X } from 'lucide-react';
import { formatINR, customerInputSchema, type Customer, type Sale } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

export default function CustomersPage() {
  const { shop, t } = useShop();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [customerSales, setCustomerSales] = useState<Sale[]>([]);

  const loadCustomers = useCallback(async () => {
    if (!shop?.id) return;
    const supabase = createClient();
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('shop_id', shop.id)
      .order('name');
    setCustomers((data ?? []) as Customer[]);
  }, [shop?.id]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  function openAdd() {
    setEditing(null);
    setName('');
    setPhone('');
    setAddress('');
    setError(null);
    setModalOpen(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone ?? '');
    setAddress(c.address ?? '');
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!shop?.id) return;
    const parsed = customerInputSchema.safeParse({ name, phone, address });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid customer');
      return;
    }

    const supabase = createClient();
    const payload = {
      shop_id: shop.id,
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      address: parsed.data.address || null,
    };

    if (editing) {
      await supabase.from('customers').update(payload).eq('id', editing.id).eq('shop_id', shop.id);
    } else {
      await supabase.from('customers').insert(payload);
    }
    setModalOpen(false);
    loadCustomers();
  }

  async function openDetail(c: Customer) {
    if (!shop?.id) return;
    setDetailCustomer(c);
    const supabase = createClient();
    const { data } = await supabase
      .from('sales')
      .select('*')
      .eq('shop_id', shop.id)
      .eq('customer_id', c.id)
      .order('created_at', { ascending: false })
      .limit(20);
    setCustomerSales((data ?? []) as Sale[]);
  }

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase().trim();
    return !q || c.name.toLowerCase().includes(q) || (c.phone ?? '').includes(q);
  });

  return (
    <AppShell title={t.nav.customers} onGlobalSearch={setSearch}>
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="relative flex items-center w-full sm:w-80">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name or phone..."
            className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant"
          />
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-xs px-lg py-sm rounded-md bg-primary text-on-primary font-label text-label-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      <section className="bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Customer</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Phone</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Total Purchases</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Udhaar Balance</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-lg py-xl text-center text-on-surface-variant">
                    <Users className="w-6 h-6 mx-auto mb-xs text-muted-text" />
                    No customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-container-low/50">
                    <td className="px-lg py-md">
                      <p className="font-title text-title-md text-on-surface">{c.name}</p>
                      {c.address && <p className="font-body text-body-sm text-on-surface-variant">{c.address}</p>}
                    </td>
                    <td className="px-lg py-md font-mono text-mono-sm text-on-surface-variant">
                      {c.phone || '—'}
                    </td>
                    <td className="px-lg py-md font-body text-body-md text-right tabular-nums">
                      {formatINR(Number(c.total_purchases))}
                    </td>
                    <td className="px-lg py-md font-title text-title-md text-right tabular-nums">
                      <span className={Number(c.credit_balance) > 0 ? 'text-saffron' : 'text-success'}>
                        {formatINR(Number(c.credit_balance))}
                      </span>
                    </td>
                    <td className="px-lg py-md text-right">
                      <div className="inline-flex items-center gap-xs">
                        <button
                          type="button"
                          onClick={() => openDetail(c)}
                          className="p-xs rounded-md hover:bg-surface-container text-primary"
                          title="View purchase history"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="p-xs rounded-md hover:bg-surface-container text-royal-blue"
                          title="Edit customer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-lg">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <div className="flex items-center justify-between mb-md">
              <h2 className="font-headline text-headline-sm">
                {editing ? 'Edit Customer' : 'Add Customer'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <p className="mb-md p-sm rounded-md bg-error-container text-on-error-container text-body-sm">
                {error}
              </p>
            )}
            <form onSubmit={handleSave} className="flex flex-col gap-md">
              <div>
                <label className="block font-label text-label-md mb-xs">Customer Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ramesh Kumar"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9823012345"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Lane 3, Kothrud"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div className="flex justify-end gap-sm pt-sm">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-md py-sm rounded-md bg-surface-container-low font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-lg py-sm rounded-md bg-primary text-on-primary font-label text-label-md"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailCustomer && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-lg">
          <div className="w-full max-w-lg bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <div className="flex items-center justify-between mb-md">
              <h2 className="font-headline text-headline-sm">{detailCustomer.name}</h2>
              <button type="button" onClick={() => setDetailCustomer(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-md text-body-sm text-on-surface-variant mb-md">
              <span className="inline-flex items-center gap-xs">
                <Phone className="w-4 h-4" /> {detailCustomer.phone || 'No phone'}
              </span>
              <span className="inline-flex items-center gap-xs">
                <MapPin className="w-4 h-4" /> {detailCustomer.address || 'No address'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-md mb-md">
              <div className="p-md rounded-md bg-surface-container-low">
                <p className="text-label-sm text-on-surface-variant">Total Purchases</p>
                <p className="font-headline text-headline-sm tabular-nums">
                  {formatINR(Number(detailCustomer.total_purchases))}
                </p>
              </div>
              <div className="p-md rounded-md bg-saffron-container">
                <p className="text-label-sm text-on-saffron-container">Outstanding Udhaar</p>
                <p className="font-headline text-headline-sm text-saffron tabular-nums">
                  {formatINR(Number(detailCustomer.credit_balance))}
                </p>
              </div>
            </div>
            <h3 className="font-title text-title-md mb-xs">Recent Bills</h3>
            <div className="max-h-56 overflow-y-auto divide-y divide-outline-variant">
              {customerSales.length === 0 ? (
                <p className="py-md text-body-sm text-on-surface-variant">No bills yet.</p>
              ) : (
                customerSales.map((s) => (
                  <div key={s.id} className="py-sm flex justify-between text-body-sm">
                    <span className="font-mono">{s.invoice_number}</span>
                    <span className="uppercase">{s.payment_method}</span>
                    <span className="font-title tabular-nums">{formatINR(Number(s.total_amount))}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
