import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import { Search, Plus, X } from 'lucide-react-native';
import { colors, radii, spacing, formatINR, customerInputSchema, type Customer } from '@kirana/shared';
import { supabase } from '../../src/lib/supabase';
import { useMobileShop } from '../../src/lib/shop-context';

export default function MobileCustomersScreen() {
  const { shop } = useMobileShop();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [addModal, setAddModal] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const [payTarget, setPayTarget] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const loadCustomers = useCallback(async () => {
    if (!shop?.id) return;
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('shop_id', shop.id)
      .order('credit_balance', { ascending: false });
    setCustomers((data ?? []) as Customer[]);
  }, [shop?.id]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function handleAddCustomer() {
    if (!shop?.id) return;
    const parsed = customerInputSchema.safeParse({ name, phone });
    if (!parsed.success) {
      Alert.alert('Invalid Customer', parsed.error.errors[0]?.message ?? 'Check fields');
      return;
    }
    const { error } = await supabase.from('customers').insert({
      shop_id: shop.id,
      name: parsed.data.name,
      phone: parsed.data.phone || null,
    });
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setAddModal(false);
    setName('');
    setPhone('');
    loadCustomers();
  }

  async function handleRecordPayment() {
    if (!shop?.id || !payTarget) return;
    const amt = Number(payAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid Amount', 'Enter a positive payment amount.');
      return;
    }
    const { error } = await supabase.rpc('record_udhaar_payment', {
      p_shop_id: shop.id,
      p_customer_id: payTarget.id,
      p_amount: amt,
      p_payment_method: 'cash',
      p_note: 'Received on mobile',
    });
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setPayTarget(null);
    setPayAmount('');
    loadCustomers();
  }

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase().trim();
    return !q || c.name.toLowerCase().includes(q) || (c.phone ?? '').includes(q);
  });

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.searchBox}>
          <Search color={colors.onSurfaceVariant} size={18} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search customers..."
            placeholderTextColor={colors.mutedText}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Plus color={colors.onPrimary} size={20} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadCustomers();
              setRefreshing(false);
            }}
          />
        }
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
        renderItem={({ item }) => {
          const hasCredit = Number(item.credit_balance) > 0;
          return (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>{item.phone || 'No phone'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={[styles.balance, hasCredit ? styles.udhaar : styles.clear]}>
                  {formatINR(Number(item.credit_balance))}
                </Text>
                {hasCredit ? (
                  <TouchableOpacity
                    style={styles.payBtn}
                    onPress={() => {
                      setPayTarget(item);
                      setPayAmount(String(item.credit_balance));
                    }}
                  >
                    <Text style={styles.payBtnText}>Receive</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      <Modal visible={addModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Customer</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <X color={colors.onSurface} size={20} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Customer name"
              placeholderTextColor={colors.mutedText}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone number"
              placeholderTextColor={colors.mutedText}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddCustomer}>
              <Text style={styles.primaryBtnText}>Save Customer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(payTarget)} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Receive Payment — {payTarget?.name}</Text>
              <TouchableOpacity onPress={() => setPayTarget(null)}>
                <X color={colors.onSurface} size={20} />
              </TouchableOpacity>
            </View>
            <Text style={styles.meta}>
              Pending Udhaar: {formatINR(Number(payTarget?.credit_balance ?? 0))}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Amount (₹)"
              placeholderTextColor={colors.mutedText}
              keyboardType="numeric"
              value={payAmount}
              onChangeText={setPayAmount}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleRecordPayment}>
              <Text style={styles.primaryBtnText}>Record Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  topRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: colors.onSurface },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.md,
  },
  name: { fontSize: 15, fontWeight: '600', color: colors.onSurface },
  meta: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  balance: { fontSize: 16, fontWeight: '700' },
  udhaar: { color: colors.saffron },
  clear: { color: colors.success },
  payBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.md,
  },
  payBtnText: { color: colors.onPrimary, fontSize: 12, fontWeight: '600' },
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
    color: colors.onSurface,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.onPrimary, fontSize: 15, fontWeight: '600' },
});
