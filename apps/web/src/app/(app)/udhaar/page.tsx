'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { BookOpen, IndianRupee, CheckCircle2, X } from 'lucide-react';
import {
  formatINR,
  udhaarPaymentSchema,
  type Customer,
  type CustomerLedgerEntry,
} from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

export default function UdhaarLedgerPage() {
  const { shop, t } = useShop();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [ledger, setLedger] = useState<(CustomerLedgerEntry & { customer_name?: string })[]>([]);
  const [payCustomer, setPayCustomer] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'cash' | 'upi'>('cash');
  const [payNote, setPayNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadUdhaar = useCallback(async () => {
    if (!shop?.id) return;
    const supabase = createClient();
    const [{ data: custRows }, { data: ledgerRows }] = await Promise.all([
      supabase
        .from('customers')
        .select('*')
        .eq('shop_id', shop.id)
        .order('credit_balance', { ascending: false }),
      supabase
        .from('customer_ledger')
        .select('*, customers(name)')
        .eq('shop_id', shop.id)
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    setCustomers((custRows ?? []) as Customer[]);
    setLedger(
      ((ledgerRows ?? []) as (CustomerLedgerEntry & { customers?: { name: string } })[]).map(
        (row) => ({
          ...row,
          customer_name: row.customers?.name ?? 'Customer',
        })
      )
    );
  }, [shop?.id]);

  useEffect(() => {
    loadUdhaar();
  }, [loadUdhaar]);

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!shop?.id || !payCustomer) return;
    setError(null);
    const parsed = udhaarPaymentSchema.safeParse({
      customerId: payCustomer.id,
      amount: payAmount,
      paymentMethod: payMethod,
      note: payNote,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid payment');
      return;
    }

    const supabase = createClient();
    const { error: rpcErr } = await supabase.rpc('record_udhaar_payment', {
      p_shop_id: shop.id,
      p_customer_id: payCustomer.id,
      p_amount: parsed.data.amount,
      p_payment_method: parsed.data.paymentMethod,
      p_note: parsed.data.note || 'Udhaar repayment',
    });

    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }

    setNotice(`Recorded ${formatINR(parsed.data.amount)} from ${payCustomer.name}`);
    setPayCustomer(null);
    setPayAmount('');
    setPayNote('');
    loadUdhaar();
  }

  const totalOutstanding = customers.reduce((sum, c) => sum + Number(c.credit_balance || 0), 0);

  return (
    <AppShell title={t.nav.udhaar}>
      {notice && (
        <div className="p-md rounded-md bg-success-container text-on-success-container flex items-center justify-between text-body-sm">
          <span className="flex items-center gap-xs">
            <CheckCircle2 className="w-4 h-4" /> {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary Banner */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-lg shadow-sm flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <span className="w-12 h-12 rounded-lg bg-saffron-container text-saffron flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </span>
          <div>
            <p className="font-title text-title-md text-on-surface-variant">Total Udhaar Receivable</p>
            <p className="font-headline text-headline-lg text-saffron tabular-nums">
              {formatINR(totalOutstanding)}
            </p>
          </div>
        </div>
        <p className="font-body text-body-sm text-on-surface-variant">
          Append-only credit ledger — every credit bill and repayment is preserved permanently.
        </p>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
        {/* Customer Balances */}
        <section className="xl:col-span-5 bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden">
          <div className="px-lg py-md border-b border-outline-variant">
            <h2 className="font-headline text-headline-sm">Customer Balances</h2>
          </div>
          <div className="divide-y divide-outline-variant">
            {customers.length === 0 ? (
              <p className="p-lg text-center text-body-sm text-on-surface-variant">No customers yet.</p>
            ) : (
              customers.map((c) => (
                <div key={c.id} className="px-lg py-md flex items-center justify-between gap-sm">
                  <div>
                    <p className="font-title text-title-md text-on-surface">{c.name}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">{c.phone || 'No phone'}</p>
                  </div>
                  <div className="flex items-center gap-md">
                    <span
                      className={`font-title text-title-md tabular-nums ${
                        Number(c.credit_balance) > 0 ? 'text-saffron' : 'text-success'
                      }`}
                    >
                      {formatINR(Number(c.credit_balance))}
                    </span>
                    {Number(c.credit_balance) > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setPayCustomer(c);
                          setPayAmount(String(c.credit_balance));
                        }}
                        className="px-sm py-xs rounded-md bg-primary text-on-primary font-label text-label-sm"
                      >
                        Receive
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Ledger History */}
        <section className="xl:col-span-7 bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden">
          <div className="px-lg py-md border-b border-outline-variant">
            <h2 className="font-headline text-headline-sm">Credit &amp; Repayment History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Customer</th>
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Type</th>
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Amount</th>
                  <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {ledger.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-lg py-xl text-center text-on-surface-variant">
                      No udhaar transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  ledger.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-lg py-md">
                        <p className="font-title text-title-md">{entry.customer_name}</p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {entry.note || '—'} • {new Date(entry.created_at).toLocaleDateString('en-IN')}
                        </p>
                      </td>
                      <td className="px-lg py-md">
                        <span
                          className={`px-sm py-xs rounded-full font-label text-label-sm ${
                            entry.entry_type === 'payment_received'
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-saffron-container text-on-saffron-container'
                          }`}
                        >
                          {entry.entry_type === 'payment_received' ? 'Payment' : 'Credit Sale'}
                        </span>
                      </td>
                      <td className="px-lg py-md font-title text-title-md text-right tabular-nums">
                        {formatINR(Number(entry.amount))}
                      </td>
                      <td className="px-lg py-md font-body text-body-md text-right tabular-nums">
                        {formatINR(Number(entry.balance_after))}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {payCustomer && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-lg">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <h2 className="font-headline text-headline-sm">Record Payment — {payCustomer.name}</h2>
            <p className="text-body-sm text-on-surface-variant mt-xs">
              Pending balance: {formatINR(Number(payCustomer.credit_balance))}
            </p>
            {error && (
              <p className="mt-sm p-sm rounded-md bg-error-container text-on-error-container text-body-sm">
                {error}
              </p>
            )}
            <form onSubmit={handleRecordPayment} className="mt-md flex flex-col gap-md">
              <div>
                <label className="block font-label text-label-md mb-xs">Amount Received (₹)</label>
                <div className="relative flex items-center">
                  <IndianRupee className="w-4 h-4 text-on-surface-variant absolute left-md" />
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                  />
                </div>
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as 'cash' | 'upi')}
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                </select>
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Note</label>
                <input
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Paid via PhonePe / Cash"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div className="flex justify-end gap-sm">
                <button
                  type="button"
                  onClick={() => setPayCustomer(null)}
                  className="px-md py-sm rounded-md bg-surface-container-low font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-lg py-sm rounded-md bg-primary text-on-primary font-label text-label-md"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
