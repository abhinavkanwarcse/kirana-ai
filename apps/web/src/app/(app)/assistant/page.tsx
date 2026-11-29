'use client';

import React, { useState } from 'react';
import { Sparkles, Send, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { formatINR, AI_MODEL_OPTIONS, type AIModelId, type AIResponsePayload } from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  action?: AIResponsePayload;
  data?: Record<string, unknown>;
  executed?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Aaj kitni sale hui?',
  'Show products with low stock.',
  'Ramesh ka udhaar kitna hai?',
  'Add 5 kg rice to inventory.',
  'Record ₹500 payment from Ramesh.',
];

export default function AssistantPage() {
  const { shop, profile, language, t } = useShop();
  const [input, setInput] = useState('');
  const [selectedModel, setSelectedModel] = useState<AIModelId>('auto');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Namaste ${profile?.full_name || 'ji'}! Ask me about today's sales, low-stock items, expenses, or customer udhaar in English, Hindi, or any of the 9 supported languages.`,
    },
  ]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !shop?.id || loading) return;

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, shopId: shop.id, language, model: selectedModel }),
      });
      const json = (await res.json()) as AIResponsePayload & {
        data?: Record<string, unknown>;
        error?: string;
      };

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: 'assistant', text: json.error || 'Request failed.' },
        ]);
        return;
      }

      let replyText = json.reply;
      if (json.intent === 'query_sales' && json.data) {
        const d = json.data as { count?: number; total?: number };
        replyText = `${json.reply} (${d.count ?? 0} bills, ${formatINR(Number(d.total ?? 0))})`;
      } else if (json.intent === 'query_low_stock' && json.data) {
        const d = json.data as { items?: { name: string; stock_quantity: number; unit: string }[] };
        const names = (d.items ?? []).map((i) => `${i.name} (${i.stock_quantity} ${i.unit})`).join(', ');
        replyText = names ? `Low-stock items: ${names}` : 'No items are currently low on stock.';
      } else if (json.intent === 'query_expenses' && json.data) {
        const d = json.data as { count?: number; total?: number };
        replyText = `Expenses: ${formatINR(Number(d.total ?? 0))} across ${d.count ?? 0} entries.`;
      } else if (json.intent === 'query_profit' && json.data) {
        const d = json.data as { revenue?: number; expenses?: number; grossProfit?: number; netProfit?: number };
        replyText = `Revenue: ${formatINR(Number(d.revenue ?? 0))}, Gross Profit: ${formatINR(Number(d.grossProfit ?? 0))}, Expenses: ${formatINR(Number(d.expenses ?? 0))}, Est. Net Profit: ${formatINR(Number(d.netProfit ?? 0))}.`;
      } else if (json.intent === 'query_top_products' && json.data) {
        const d = json.data as { items?: { name: string; qty: number; revenue: number }[] };
        const list = (d.items ?? []).map((i) => `${i.name} (${i.qty} sold, ${formatINR(i.revenue)})`).join(', ');
        replyText = list ? `Top products: ${list}` : 'No product sales recorded for this period.';
      } else if (json.intent === 'query_customer_udhaar' && json.data) {
        const d = json.data as { customers?: { name: string; credit_balance: number }[] };
        const list = (d.customers ?? [])
          .map((c) => `${c.name}: ${formatINR(Number(c.credit_balance))}`)
          .join(', ');
        replyText = list || 'No matching customer found.';
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: replyText,
          action: json,
          data: json.data,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: 'Network error contacting Kirana AI.' },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function approveAction(msgId: string, action: AIResponsePayload) {
    if (!shop?.id) return;
    const supabase = createClient();

    if (action.intent === 'propose_create_product') {
      const { data: existing } = await supabase
        .from('products')
        .select('id, name')
        .eq('shop_id', shop.id)
        .ilike('name', action.productName.trim())
        .limit(1)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase.rpc('adjust_product_stock', {
          p_shop_id: shop.id,
          p_product_id: existing.id,
          p_quantity_delta: action.stockQuantity || 1,
          p_movement_type: 'purchase',
          p_note: 'Added via Kirana AI',
        });
        if (!error) {
          setMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m))
          );
        }
        return;
      }

      const { error } = await supabase.from('products').insert({
        shop_id: shop.id,
        name: action.productName.trim(),
        unit: action.unit || 'pcs',
        purchase_price: action.purchasePrice ?? 0,
        selling_price: action.sellingPrice,
        stock_quantity: action.stockQuantity ?? 1,
        low_stock_threshold: 5,
      });

      if (error) {
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: 'assistant', text: `Failed to create product: ${error.message}` },
        ]);
        return;
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m))
      );
      return;
    }

    if (action.intent === 'propose_add_stock') {
      const { data: prod } = await supabase
        .from('products')
        .select('id, name')
        .eq('shop_id', shop.id)
        .ilike('name', `%${action.productName}%`)
        .limit(1)
        .maybeSingle();

      if (!prod) {
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: 'assistant', text: `Could not find product "${action.productName}".` },
        ]);
        return;
      }

      const { error } = await supabase.rpc('adjust_product_stock', {
        p_shop_id: shop.id,
        p_product_id: prod.id,
        p_quantity_delta: action.quantityDelta,
        p_movement_type: 'purchase',
        p_note: 'Added via Kirana AI',
      });

      if (!error) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m))
        );
      }
    }

    if (action.intent === 'propose_record_udhaar_payment') {
      const { data: cust } = await supabase
        .from('customers')
        .select('id, name')
        .eq('shop_id', shop.id)
        .ilike('name', `%${action.customerName}%`)
        .limit(1)
        .maybeSingle();

      if (!cust) {
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: 'assistant', text: `Could not find customer "${action.customerName}".` },
        ]);
        return;
      }

      const { error } = await supabase.rpc('record_udhaar_payment', {
        p_shop_id: shop.id,
        p_customer_id: cust.id,
        p_amount: action.amount,
        p_payment_method: action.paymentMethod,
        p_note: 'Recorded via Kirana AI',
      });

      if (!error) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m))
        );
      }
    }
  }

  return (
    <AppShell title={t.nav.aiAssistant}>
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col h-[calc(100vh-11rem)]">
        {/* Model Selector Bar */}
        <div className="px-lg py-sm border-b border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-sm rounded-t-xl">
          <div className="flex items-center gap-xs">
            <Sparkles className="w-4 h-4 text-violet" />
            <span className="font-label text-label-md text-on-surface">Gemini Model</span>
          </div>
          <select
            aria-label="Select Gemini AI model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value as AIModelId)}
            className="px-md py-xs rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-md focus:border-primary outline-none"
          >
            {AI_MODEL_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-lg flex flex-col gap-md">
          {messages.map((m) => {
            const needsConfirm =
              m.action &&
              (m.action.intent === 'propose_add_stock' ||
                m.action.intent === 'propose_create_product' ||
                m.action.intent === 'propose_record_udhaar_payment');

            return (
              <div
                key={m.id}
                className={`flex flex-col gap-sm ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-md py-sm shadow-sm ${
                    m.role === 'user'
                      ? 'bg-primary text-on-primary rounded-br-sm'
                      : 'bg-surface-container-low border border-outline-variant text-on-surface rounded-bl-sm'
                  }`}
                >
                  <p className="font-body text-body-md">{m.text}</p>
                </div>

                {needsConfirm && m.action && (
                  <article className="max-w-md w-full bg-surface-container-lowest rounded-lg border-2 border-violet/30 p-md shadow-sm flex flex-col gap-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-xs">
                        <ShieldCheck className="w-4 h-4 text-violet" />
                        <span className="font-title text-title-md">Confirm Action</span>
                      </div>
                      <span className="px-sm py-xs rounded-full bg-saffron-container text-on-saffron-container font-label text-label-sm">
                        {m.executed ? 'Completed' : 'Needs Approval'}
                      </span>
                    </div>

                    <div className="bg-surface-container-low rounded-md p-sm font-body text-body-sm text-on-surface">
                      {m.action.intent === 'propose_create_product' && (
                        <span>
                          Create <strong>{m.action.productName}</strong> • Price:{' '}
                          <strong className="tabular-nums">{formatINR(m.action.sellingPrice)}</strong> • Qty:{' '}
                          <strong className="tabular-nums">{m.action.stockQuantity} {m.action.unit}</strong>
                        </span>
                      )}
                      {m.action.intent === 'propose_add_stock' && (
                        <span>
                          Add <strong>+{m.action.quantityDelta} {m.action.unit || 'units'}</strong> to{' '}
                          <strong>{m.action.productName}</strong>
                        </span>
                      )}
                      {m.action.intent === 'propose_record_udhaar_payment' && (
                        <span>
                          Record <strong className="tabular-nums">{formatINR(m.action.amount)}</strong> ({m.action.paymentMethod.toUpperCase()}) from{' '}
                          <strong>{m.action.customerName}</strong>
                        </span>
                      )}
                    </div>

                    {m.executed ? (
                      <div className="flex items-center gap-xs text-success font-label text-label-md">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Action executed and saved to database.</span>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-sm">
                        <button
                          type="button"
                          onClick={() => approveAction(m.id, m.action!)}
                          className="inline-flex items-center gap-xs px-md py-sm rounded-md bg-primary text-on-primary font-label text-label-md"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>{t.actions.confirm}</span>
                        </button>
                      </div>
                    )}
                  </article>
                )}
              </div>
            );
          })}
        </div>

        {/* Suggested Prompts */}
        <div className="px-lg py-sm border-t border-outline-variant flex flex-wrap gap-xs bg-surface-container-low">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p)}
              className="px-md py-xs rounded-full bg-surface-container-lowest border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-md border-t border-outline-variant flex items-center gap-sm"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Kirana AI in English, Hindi, or your shop language..."
            className="flex-1 px-md py-sm rounded-full bg-surface-container-low border border-outline-variant focus:border-primary outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-on-primary disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </AppShell>
  );
}
