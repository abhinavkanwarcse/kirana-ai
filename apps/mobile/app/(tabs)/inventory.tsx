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
import { colors, radii, spacing, formatINR, productInputSchema, type Product } from '@kirana/shared';
import { supabase } from '../../src/lib/supabase';
import { useMobileShop } from '../../src/lib/shop-context';

export default function MobileInventoryScreen() {
  const { shop } = useMobileShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [addModal, setAddModal] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [stock, setStock] = useState('');

  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('');

  const loadProducts = useCallback(async () => {
    if (!shop?.id) return;
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('shop_id', shop.id)
      .eq('is_active', true)
      .order('name');
    setProducts((data ?? []) as Product[]);
  }, [shop?.id]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  async function handleAddProduct() {
    if (!shop?.id) return;
    const parsed = productInputSchema.safeParse({
      name,
      unit,
      purchasePrice,
      sellingPrice,
      stockQuantity: stock,
      lowStockThreshold: 5,
    });
    if (!parsed.success) {
      Alert.alert('Invalid Product', parsed.error.errors[0]?.message ?? 'Check fields');
      return;
    }

    const { error } = await supabase.from('products').insert({
      shop_id: shop.id,
      name: parsed.data.name,
      unit: parsed.data.unit,
      purchase_price: parsed.data.purchasePrice,
      selling_price: parsed.data.sellingPrice,
      stock_quantity: parsed.data.stockQuantity,
      low_stock_threshold: parsed.data.lowStockThreshold,
    });

    if (error) {
      Alert.alert('Error', error.message);
      return;
    }

    setAddModal(false);
    setName('');
    setPurchasePrice('');
    setSellingPrice('');
    setStock('');
    loadProducts();
  }

  async function handleAdjustStock() {
    if (!shop?.id || !adjustTarget) return;
    const delta = Number(adjustDelta);
    if (Number.isNaN(delta) || delta === 0) {
      Alert.alert('Invalid Quantity', 'Enter a non-zero number (e.g. 5 or -2).');
      return;
    }
    const { error } = await supabase.rpc('adjust_product_stock', {
      p_shop_id: shop.id,
      p_product_id: adjustTarget.id,
      p_quantity_delta: delta,
      p_movement_type: delta > 0 ? 'purchase' : 'adjustment',
      p_note: 'Mobile stock adjustment',
    });
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setAdjustTarget(null);
    setAdjustDelta('');
    loadProducts();
  }

  const filtered = products.filter((p) => {
    const q = search.toLowerCase().trim();
    return !q || p.name.toLowerCase().includes(q) || (p.barcode ?? '').toLowerCase().includes(q);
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
            placeholder="Search products..."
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
              await loadProducts();
              setRefreshing(false);
            }}
          />
        }
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
        renderItem={({ item }) => {
          const low = Number(item.stock_quantity) <= Number(item.low_stock_threshold);
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => {
                setAdjustTarget(item);
                setAdjustDelta('5');
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  Buy {formatINR(Number(item.purchase_price))} • Sell {formatINR(Number(item.selling_price))}
                </Text>
              </View>
              <View style={[styles.badge, low ? styles.badgeWarn : styles.badgeOk]}>
                <Text style={[styles.badgeText, low ? styles.badgeWarnText : styles.badgeOkText]}>
                  {item.stock_quantity} {item.unit}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Add Product Modal */}
      <Modal visible={addModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Product</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <X color={colors.onSurface} size={20} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Product name (e.g. Tata Salt 1kg)"
              placeholderTextColor={colors.mutedText}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Unit (pcs, kg, L)"
              placeholderTextColor={colors.mutedText}
              value={unit}
              onChangeText={setUnit}
            />
            <TextInput
              style={styles.input}
              placeholder="Purchase price (₹)"
              placeholderTextColor={colors.mutedText}
              keyboardType="numeric"
              value={purchasePrice}
              onChangeText={setPurchasePrice}
            />
            <TextInput
              style={styles.input}
              placeholder="Selling price (₹)"
              placeholderTextColor={colors.mutedText}
              keyboardType="numeric"
              value={sellingPrice}
              onChangeText={setSellingPrice}
            />
            <TextInput
              style={styles.input}
              placeholder="Opening stock quantity"
              placeholderTextColor={colors.mutedText}
              keyboardType="numeric"
              value={stock}
              onChangeText={setStock}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddProduct}>
              <Text style={styles.primaryBtnText}>Save Product</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal visible={Boolean(adjustTarget)} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Adjust Stock — {adjustTarget?.name}</Text>
              <TouchableOpacity onPress={() => setAdjustTarget(null)}>
                <X color={colors.onSurface} size={20} />
              </TouchableOpacity>
            </View>
            <Text style={styles.meta}>
              Current: {adjustTarget?.stock_quantity} {adjustTarget?.unit}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Change (+5 or -2)"
              placeholderTextColor={colors.mutedText}
              keyboardType="numbers-and-punctuation"
              value={adjustDelta}
              onChangeText={setAdjustDelta}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAdjustStock}>
              <Text style={styles.primaryBtnText}>Update Stock</Text>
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
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.full },
  badgeOk: { backgroundColor: colors.successContainer },
  badgeWarn: { backgroundColor: colors.warningContainer },
  badgeText: { fontSize: 12, fontWeight: '600' },
  badgeOkText: { color: colors.onSuccessContainer },
  badgeWarnText: { color: colors.onWarningContainer },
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
