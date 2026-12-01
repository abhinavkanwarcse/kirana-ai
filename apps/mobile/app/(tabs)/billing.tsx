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
} from 'react-native';
import { Search, CheckCircle2, UserCheck, QrCode, X } from 'lucide-react-native';
import {
  colors,
  radii,
  spacing,
  formatINR,
  addMoney,
  multiplyMoney,
  type Product,
  type Customer,
  type PaymentMethod,
} from '@kirana/shared';
import { supabase } from '../../src/lib/supabase';
import { useMobileShop } from '../../src/lib/shop-context';
import { UpiQrModal } from '../../src/components/UpiQrModal';

interface CartItem {
  product: Product;
  quantity: number;
}

export default function MobileBillingScreen() {
  const { shop } = useMobileShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerModal, setCustomerModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => `mob-${Date.now()}-${Math.random()}`);

  const loadData = useCallback(async () => {
    if (!shop?.id) return;
    const [{ data: prodRows }, { data: custRows }] = await Promise.all([
      supabase.from('products').select('*').eq('shop_id', shop.id).eq('is_active', true).order('name'),
      supabase.from('customers').select('*').eq('shop_id', shop.id).order('name'),
    ]);
    setProducts((prodRows ?? []) as Product[]);
    setCustomers((custRows ?? []) as Customer[]);
  }, [shop?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function getQty(productId: string) {
    return cart.find((c) => c.product.id === productId)?.quantity ?? 0;
  }

  function updateQty(product: Product, delta: number) {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === product.id);
      const current = idx >= 0 ? prev[idx].quantity : 0;
      const next = current + delta;
      if (next <= 0) return prev.filter((c) => c.product.id !== product.id);
      if (next > Number(product.stock_quantity)) {
        Alert.alert('Stock Limit', `Only ${product.stock_quantity} ${product.unit} available.`);
        return prev;
      }
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, quantity: next } : c));
      }
      return [...prev, { product, quantity: next }];
    });
  }

  const totalAmount = cart.reduce(
    (sum, item) => addMoney(sum, multiplyMoney(Number(item.product.selling_price), item.quantity)),
    0
  );
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  async function handleCompleteSale() {
    if (!shop?.id || cart.length === 0) return;
    if (paymentMethod === 'udhaar' && !selectedCustomer) {
      Alert.alert('Select Customer', 'Please select a customer for an Udhaar (credit) sale.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('complete_sale', {
        p_shop_id: shop.id,
        p_customer_id: selectedCustomer?.id ?? null,
        p_payment_method: paymentMethod,
        p_discount_amount: 0,
        p_tax_amount: 0,
        p_idempotency_key: idempotencyKey,
        p_items: cart.map((c) => ({ product_id: c.product.id, quantity: c.quantity })),
      });

      if (error) {
        Alert.alert('Billing Error', error.message);
        return;
      }

      const res = data as { invoice_number?: string; total_amount?: number };
      Alert.alert(
        'Sale Completed',
        `Bill ${res.invoice_number} for ${formatINR(Number(res.total_amount ?? totalAmount))} saved!`
      );
      setCart([]);
      setSelectedCustomer(null);
      setIdempotencyKey(`mob-${Date.now()}-${Math.random()}`);
      loadData();
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = products.filter((p) => {
    const q = search.toLowerCase().trim();
    return !q || p.name.toLowerCase().includes(q) || (p.barcode ?? '').toLowerCase().includes(q);
  });

  return (
    <View style={styles.container}>
      {/* Top Search & Customer Row */}
      <View style={styles.topRow}>
        <View style={styles.searchBox}>
          <Search color={colors.onSurfaceVariant} size={18} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search items or barcode..."
            placeholderTextColor={colors.mutedText}
          />
        </View>
        <TouchableOpacity style={styles.customerBtn} onPress={() => setCustomerModal(true)}>
          <UserCheck color={colors.primary} size={18} />
          <Text style={styles.customerBtnText} numberOfLines={1}>
            {selectedCustomer ? selectedCustomer.name : 'Walk-in'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Product List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: 190 }}
        renderItem={({ item }) => {
          const qty = getQty(item.id);
          const out = Number(item.stock_quantity) <= 0;
          return (
            <View style={[styles.productCard, qty > 0 && styles.productCardActive]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.stockText}>
                  {item.stock_quantity} {item.unit} in stock
                </Text>
                <Text style={styles.priceText}>{formatINR(Number(item.selling_price))}</Text>
              </View>

              {qty > 0 ? (
                <View style={styles.stepper}>
                  <TouchableOpacity style={styles.stepBtn} onPress={() => updateQty(item, -1)}>
                    <Text style={styles.stepBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepQty}>{qty}</Text>
                  <TouchableOpacity style={styles.stepBtn} onPress={() => updateQty(item, 1)}>
                    <Text style={styles.stepBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  disabled={out}
                  style={[styles.addBtn, out && { opacity: 0.4 }]}
                  onPress={() => updateQty(item, 1)}
                >
                  <Text style={styles.addBtnText}>{out ? 'Out' : '+ Add'}</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {/* Bottom Checkout Sheet */}
      {cart.length > 0 && (
        <View style={styles.checkoutSheet}>
          <View style={styles.sheetTop}>
            <View>
              <Text style={styles.sheetCount}>{totalCount} items in cart</Text>
              <Text style={styles.sheetTotal}>Total: {formatINR(totalAmount)}</Text>
            </View>
            <View style={styles.methodRow}>
              {(['upi', 'cash', 'udhaar'] as PaymentMethod[]).map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  style={[styles.methodPill, paymentMethod === m && styles.methodPillActive]}
                >
                  <Text style={[styles.methodText, paymentMethod === m && styles.methodTextActive]}>
                    {m.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {paymentMethod === 'upi' && (
              <TouchableOpacity
                style={[styles.completeBtn, { flex: 1, backgroundColor: colors.royalBlueContainer }]}
                onPress={() => setQrModalOpen(true)}
              >
                <QrCode color={colors.royalBlue} size={18} />
                <Text style={[styles.completeBtnText, { color: colors.royalBlue }]}>Show UPI QR</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.completeBtn, { flex: 2 }, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={handleCompleteSale}
            >
              <CheckCircle2 color={colors.onPrimary} size={18} />
              <Text style={styles.completeBtnText}>
                {submitting ? 'Completing...' : `Complete • ${formatINR(totalAmount)}`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <UpiQrModal
        visible={qrModalOpen}
        upiId={shop?.upi_id}
        shopName={shop?.name ?? 'Kirana Store'}
        amount={totalAmount}
        onClose={() => setQrModalOpen(false)}
        onConfirmPaid={() => {
          setQrModalOpen(false);
          handleCompleteSale();
        }}
      />

      {/* Customer Picker Modal */}
      <Modal visible={customerModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Customer</Text>
              <TouchableOpacity onPress={() => setCustomerModal(false)}>
                <X color={colors.onSurface} size={20} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.customerOption}
              onPress={() => {
                setSelectedCustomer(null);
                setCustomerModal(false);
              }}
            >
              <Text style={styles.productName}>Walk-in Customer</Text>
            </TouchableOpacity>
            <FlatList
              data={customers}
              keyExtractor={(c) => c.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.customerOption}
                  onPress={() => {
                    setSelectedCustomer(item);
                    setCustomerModal(false);
                  }}
                >
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text style={styles.stockText}>
                    Udhaar: {formatINR(Number(item.credit_balance))}
                  </Text>
                </TouchableOpacity>
              )}
            />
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
  customerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    maxWidth: 120,
  },
  customerBtnText: { color: colors.onPrimaryContainer, fontWeight: '600', fontSize: 12 },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.md,
  },
  productCardActive: { borderWidth: 2, borderColor: colors.primary },
  productName: { fontSize: 15, fontWeight: '600', color: colors.onSurface },
  stockText: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  priceText: { fontSize: 16, fontWeight: '700', color: colors.onSurface, marginTop: 4 },
  addBtn: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  addBtnText: { color: colors.onPrimaryContainer, fontWeight: '600', fontSize: 13 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.md,
    backgroundColor: colors.primaryContainer,
  },
  stepBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 16, fontWeight: '700', color: colors.onPrimaryContainer },
  stepQty: { width: 26, textAlign: 'center', fontWeight: '700', color: colors.onPrimaryContainer },
  checkoutSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
    elevation: 10,
  },
  sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetCount: { fontSize: 12, color: colors.onSurfaceVariant },
  sheetTotal: { fontSize: 20, fontWeight: '700', color: colors.onSurface },
  methodRow: { flexDirection: 'row', gap: 6 },
  methodPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  methodPillActive: { borderColor: colors.primary, backgroundColor: colors.primaryContainer },
  methodText: { fontSize: 11, fontWeight: '600', color: colors.onSurface },
  methodTextActive: { color: colors.onPrimaryContainer },
  completeBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  completeBtnText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    maxHeight: '70%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  customerOption: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.surfaceContainerLow },
});
