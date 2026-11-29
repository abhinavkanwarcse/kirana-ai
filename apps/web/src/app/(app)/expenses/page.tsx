'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Receipt, Edit3, X } from 'lucide-react';
import { formatINR, expenseInputSchema, type Expense } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

interface ExpenseCategory {
  id: string;
  name: string;
}

export default function ExpensesPage() {
  const { shop, t } = useShop();
  const [expenses, setExpenses] = useState<(Expense & { category_name?: string })[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card' | 'other'>('cash');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadExpenses = useCallback(async () => {
    if (!shop?.id) return;
    const supabase = createClient();
    const [{ data: expRows }, { data: catRows }] = await Promise.all([
      supabase
        .from('expenses')
        .select('*, expense_categories(name)')
        .eq('shop_id', shop.id)
        .order('expense_date', { ascending: false })
        .limit(50),
      supabase.from('expense_categories').select('id, name').eq('shop_id', shop.id).order('name'),
    ]);

    setExpenses(
      ((expRows ?? []) as (Expense & { expense_categories?: { name: string } })[]).map((r) => ({
        ...r,
        category_name: r.expense_categories?.name ?? 'General',
      }))
    );
    setCategories((catRows ?? []) as ExpenseCategory[]);
  }, [shop?.id]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  function openAdd() {
    setEditing(null);
    setTitle('');
    setCategoryId(categories[0]?.id ?? '');
    setAmount('');
    setPaymentMethod('cash');
    setExpenseDate(new Date().toISOString().slice(0, 10));
    setNote('');
    setError(null);
    setModalOpen(true);
  }

  function openEdit(exp: Expense) {
    setEditing(exp);
    setTitle(exp.title);
    setCategoryId(exp.category_id ?? '');
    setAmount(String(exp.amount));
    setPaymentMethod(exp.payment_method as 'cash' | 'upi' | 'card' | 'other');
    setExpenseDate(exp.expense_date);
    setNote(exp.note ?? '');
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!shop?.id) return;
    const parsed = expenseInputSchema.safeParse({
      title,
      categoryId: categoryId || null,
      amount,
      paymentMethod,
      expenseDate,
      note,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid expense');
      return;
    }

    const supabase = createClient();
    const payload = {
      shop_id: shop.id,
      category_id: parsed.data.categoryId ?? null,
      title: parsed.data.title,
      amount: parsed.data.amount,
      payment_method: parsed.data.paymentMethod,
      expense_date: parsed.data.expenseDate,
      note: parsed.data.note || null,
    };

    if (editing) {
      await supabase.from('expenses').update(payload).eq('id', editing.id).eq('shop_id', shop.id);
    } else {
      await supabase.from('expenses').insert(payload);
    }
    setModalOpen(false);
    loadExpenses();
  }

  const filtered = expenses.filter((e) => catFilter === 'all' || e.category_id === catFilter);
  const totalFiltered = filtered.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  return (
    <AppShell title={t.nav.expenses}>
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant font-label text-label-md"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="font-title text-title-md text-saffron tabular-nums">
            Total: {formatINR(totalFiltered)}
          </span>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-xs px-lg py-sm rounded-md bg-primary text-on-primary font-label text-label-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      <section className="bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Date</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Description</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Category</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Method</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Amount</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-lg py-xl text-center text-on-surface-variant">
                    <Receipt className="w-6 h-6 mx-auto mb-xs text-muted-text" />
                    No expenses recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-surface-container-low/50">
                    <td className="px-lg py-md font-mono text-mono-sm text-on-surface-variant">{exp.expense_date}</td>
                    <td className="px-lg py-md">
                      <p className="font-title text-title-md">{exp.title}</p>
                      {exp.note && <p className="font-body text-body-sm text-on-surface-variant">{exp.note}</p>}
                    </td>
                    <td className="px-lg py-md font-label text-label-md">{exp.category_name}</td>
                    <td className="px-lg py-md font-label text-label-md uppercase">{exp.payment_method}</td>
                    <td className="px-lg py-md font-title text-title-md text-saffron text-right tabular-nums">
                      {formatINR(Number(exp.amount))}
                    </td>
                    <td className="px-lg py-md text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(exp)}
                        className="p-xs rounded-md hover:bg-surface-container text-royal-blue"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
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
                {editing ? 'Edit Expense' : 'Add Expense'}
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
                <label className="block font-label text-label-md mb-xs">Expense Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Electricity Bill / Wholesale Stock"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div className="grid grid-cols-2 gap-md">
                <div>
                  <label className="block font-label text-label-md mb-xs">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-label text-label-md mb-xs">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-md">
                <div>
                  <label className="block font-label text-label-md mb-xs">Date</label>
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-md mb-xs">Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'upi' | 'card' | 'other')}
                    className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Note</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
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
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
