import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, Modal, Alert } from 'react-native';
import { Plus, X } from 'lucide-react-native';
import { colors, radii, spacing, formatINR, expenseInputSchema, type Expense } from '@kirana/shared';
import { supabase } from '../src/lib/supabase';
import { useMobileShop } from '../src/lib/shop-context';

export default function MobileExpensesScreen() {
  const { shop } = useMobileShop();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');

  const loadExpenses = useCallback(async () => {
    if (!shop?.id) return;
    const { data } = await supabase
      .from('expenses')
      .select('*')
      .eq('shop_id', shop.id)
      .order('expense_date', { ascending: false })
      .limit(40);
    setExpenses((data ?? []) as Expense[]);
  }, [shop?.id]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  async function handleAdd() {
    if (!shop?.id) return;
    const parsed = expenseInputSchema.safeParse({
      title,
      amount,
      paymentMethod: 'cash',
      expenseDate: new Date().toISOString().slice(0, 10),
    });
    if (!parsed.success) {
      Alert.alert('Invalid Expense', parsed.error.errors[0]?.message ?? 'Check fields');
      return;
    }
    await supabase.from('expenses').insert({
      shop_id: shop.id,
      title: parsed.data.title,
      amount: parsed.data.amount,
      payment_method: parsed.data.paymentMethod,
      expense_date: parsed.data.expenseDate,
    });
    setModalOpen(false);
    setTitle('');
    setAmount('');
    loadExpenses();
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={expenses}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
        ListEmptyComponent={<Text style={styles.muted}>No expenses recorded yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.muted}>{item.expense_date}</Text>
            </View>
            <Text style={styles.amount}>{formatINR(Number(item.amount))}</Text>
          </View>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => setModalOpen(true)}>
        <Plus color={colors.onPrimary} size={24} />
      </TouchableOpacity>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Expense</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X color={colors.onSurface} size={20} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Expense description"
              placeholderTextColor={colors.mutedText}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Amount (₹)"
              placeholderTextColor={colors.mutedText}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAdd}>
              <Text style={styles.primaryBtnText}>Save Expense</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.md,
  },
  title: { fontSize: 15, fontWeight: '600', color: colors.onSurface },
  muted: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  amount: { fontSize: 16, fontWeight: '700', color: colors.saffron },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  input: {
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.onPrimary, fontSize: 15, fontWeight: '600' },
});
