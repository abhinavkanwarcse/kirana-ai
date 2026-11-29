import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Send, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react-native';
import { colors, radii, spacing, formatINR, AI_MODEL_OPTIONS, type AIModelId, type AIResponsePayload } from '@kirana/shared';
import { supabase } from '../../src/lib/supabase';
import { useMobileShop } from '../../src/lib/shop-context';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  action?: AIResponsePayload;
  executed?: boolean;
}

const PROMPTS = [
  'Aaj kitni sale hui?',
  'Show products with low stock.',
  'Ramesh ka udhaar kitna hai?',
];

export default function MobileAssistantScreen() {
  const { shop, profile, language } = useMobileShop();
  const [input, setInput] = useState('');
  const [selectedModel, setSelectedModel] = useState<AIModelId>('auto');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Namaste ${profile?.full_name || 'ji'}! Ask me about today's sales, low-stock items, expenses, or customer udhaar in any of the 9 supported languages.`,
    },
  ]);

  async function handleSend(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !shop?.id || loading) return;

    setMessages((prev) => [...prev, { id: String(Date.now()), role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const apiBase = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000';
      const { data: sessionData } = await supabase.auth.getSession();
      const res = await fetch(`${apiBase}/api/ai/assistant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionData.session?.access_token ?? ''}`,
        },
        body: JSON.stringify({ message: trimmed, shopId: shop.id, language, model: selectedModel }),
      });

      const json = (await res.json()) as AIResponsePayload & { data?: Record<string, unknown>; error?: string };
      let reply = json.reply || json.error || 'Unable to process request.';

      if (json.intent === 'query_sales' && json.data) {
        const d = json.data as { count?: number; total?: number };
        reply = `${json.reply} (${d.count ?? 0} bills, ${formatINR(Number(d.total ?? 0))})`;
      }

      setMessages((prev) => [
        ...prev,
        { id: String(Date.now() + 1), role: 'assistant', text: reply, action: json },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: 'assistant',
          text: 'Could not reach the local Kirana AI server. Ensure the web server is running on port 3000.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(msgId: string, action: AIResponsePayload) {
    if (!shop?.id) return;
    if (action.intent === 'propose_create_product') {
      const { error } = await supabase.from('products').insert({
        shop_id: shop.id,
        name: action.productName.trim(),
        unit: action.unit || 'pcs',
        purchase_price: action.purchasePrice ?? 0,
        selling_price: action.sellingPrice,
        stock_quantity: action.stockQuantity ?? 1,
        low_stock_threshold: 5,
      });
      if (!error) {
        setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m)));
      }
      return;
    }

    if (action.intent === 'propose_add_stock') {
      const { data: prod } = await supabase
        .from('products')
        .select('id')
        .eq('shop_id', shop.id)
        .ilike('name', `%${action.productName}%`)
        .limit(1)
        .maybeSingle();

      if (prod) {
        await supabase.rpc('adjust_product_stock', {
          p_shop_id: shop.id,
          p_product_id: prod.id,
          p_quantity_delta: action.quantityDelta,
          p_movement_type: 'purchase',
          p_note: 'Added via Kirana AI Mobile',
        });
        setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m)));
      }
    } else if (action.intent === 'propose_record_udhaar_payment') {
      const { data: cust } = await supabase
        .from('customers')
        .select('id')
        .eq('shop_id', shop.id)
        .ilike('name', `%${action.customerName}%`)
        .limit(1)
        .maybeSingle();

      if (cust) {
        await supabase.rpc('record_udhaar_payment', {
          p_shop_id: shop.id,
          p_customer_id: cust.id,
          p_amount: action.amount,
          p_payment_method: action.paymentMethod,
          p_note: 'Recorded via Kirana AI Mobile',
        });
        setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m)));
      }
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLowest }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, alignItems: 'center', gap: 8 }}
      >
        {AI_MODEL_OPTIONS.map((m) => (
          <TouchableOpacity
            key={m.id}
            onPress={() => setSelectedModel(m.id)}
            style={[
              styles.promptChip,
              selectedModel === m.id && { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
            ]}
          >
            <Text
              style={[
                styles.promptText,
                selectedModel === m.id && { color: colors.onPrimaryContainer, fontWeight: '700' },
              ]}
            >
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        {messages.map((m) => {
          const needsConfirm =
            m.action &&
            (m.action.intent === 'propose_add_stock' ||
              m.action.intent === 'propose_create_product' ||
              m.action.intent === 'propose_record_udhaar_payment');
          return (
            <View key={m.id} style={m.role === 'user' ? styles.userAlign : styles.botAlign}>
              <View style={m.role === 'user' ? styles.userBubble : styles.botBubble}>
                <Text style={m.role === 'user' ? styles.userText : styles.botText}>{m.text}</Text>
              </View>

              {needsConfirm && m.action ? (
                <View style={styles.confirmCard}>
                  <View style={styles.confirmHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <ShieldCheck color={colors.violet} size={18} />
                      <Text style={styles.confirmTitle}>Confirm Action</Text>
                    </View>
                    <Text style={styles.confirmBadge}>
                      {m.executed ? 'Completed' : 'Needs Approval'}
                    </Text>
                  </View>

                  {m.executed ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 color={colors.success} size={16} />
                      <Text style={{ color: colors.success, fontWeight: '600', fontSize: 13 }}>
                        Saved to database
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleApprove(m.id, m.action!)}
                    >
                      <Sparkles color={colors.onPrimary} size={16} />
                      <Text style={styles.approveBtnText}>Approve &amp; Execute</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : null}
            </View>
          );
        })}

        <View style={styles.promptsRow}>
          {PROMPTS.map((p) => (
            <TouchableOpacity key={p} style={styles.promptChip} onPress={() => handleSend(p)}>
              <Text style={styles.promptText}>{p}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Ask Kirana AI in any language..."
          placeholderTextColor={colors.mutedText}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && { opacity: 0.5 }]}
          disabled={!input.trim() || loading}
          onPress={() => handleSend(input)}
        >
          <Send color={colors.onPrimary} size={18} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  userAlign: { alignItems: 'flex-end', gap: 6 },
  botAlign: { alignItems: 'flex-start', gap: 6 },
  userBubble: {
    maxWidth: '82%',
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    borderBottomRightRadius: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  botBubble: {
    maxWidth: '88%',
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.lg,
    borderBottomLeftRadius: 4,
    padding: spacing.md,
  },
  userText: { color: colors.onPrimary, fontSize: 14 },
  botText: { color: colors.onSurface, fontSize: 14, lineHeight: 20 },
  confirmCard: {
    width: '90%',
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: 'rgba(109,40,217,0.3)',
    padding: spacing.md,
    gap: spacing.sm,
  },
  confirmHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  confirmTitle: { fontWeight: '700', fontSize: 14, color: colors.onSurface },
  confirmBadge: {
    fontSize: 11,
    fontWeight: '600',
    backgroundColor: colors.saffronContainer,
    color: colors.onSaffronContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 10,
  },
  approveBtnText: { color: colors.onPrimary, fontWeight: '600', fontSize: 13 },
  promptsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  promptChip: {
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  promptText: { fontSize: 12, color: colors.onSurface },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.onSurface,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
