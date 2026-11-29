import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ReceiptIndianRupee,
  Receipt,
  BarChart3,
  Settings,
  AlertTriangle,
  Sparkles,
} from 'lucide-react-native';
import { colors, radii, spacing, formatINR, type Product, type Sale } from '@kirana/shared';
import { supabase } from '../../src/lib/supabase';
import { useMobileShop } from '../../src/lib/shop-context';

export default function MobileHomeScreen() {
  const router = useRouter();
  const { shop, profile, t } = useMobileShop();
  const [refreshing, setRefreshing] = useState(false);
  const [todaySales, setTodaySales] = useState(0);
  const [todayOrders, setTodayOrders] = useState(0);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);

  const loadHome = useCallback(async () => {
    if (!shop?.id) return;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    const [{ data: salesRows }, { data: prodRows }] = await Promise.all([
      supabase
        .from('sales')
        .select('*')
        .eq('shop_id', shop.id)
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('products')
        .select('*')
        .eq('shop_id', shop.id)
        .eq('is_active', true)
        .order('stock_quantity', { ascending: true }),
    ]);

    const allSales = (salesRows ?? []) as Sale[];
    const todayList = allSales.filter((s) => s.created_at >= startOfToday);
    setTodaySales(todayList.reduce((acc, s) => acc + Number(s.total_amount || 0), 0));
    setTodayOrders(todayList.length);
    setRecentSales(allSales.slice(0, 5));

    const low = ((prodRows ?? []) as Product[]).filter(
      (p) => Number(p.stock_quantity) <= Number(p.low_stock_threshold)
    );
    setLowStock(low.slice(0, 4));
  }, [shop?.id]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHome();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* Greeting & Hero Metric Card */}
      <View style={styles.heroCard}>
        <Text style={styles.greeting}>Namaste, {profile?.full_name || 'Shopkeeper'}</Text>
        <Text style={styles.shopName}>{shop?.name || 'Kirana Store'}</Text>

        <View style={styles.heroMetricsRow}>
          <View>
            <Text style={styles.heroLabel}>{t.dashboard.todaysSales}</Text>
            <Text style={styles.heroValue}>{formatINR(todaySales)}</Text>
          </View>
          <View style={styles.ordersPill}>
            <Text style={styles.ordersText}>{todayOrders} orders</Text>
          </View>
        </View>
      </View>

      {/* 4 Quick Action Tiles */}
      <View style={styles.actionsGrid}>
        <TouchableOpacity style={styles.actionTile} onPress={() => router.push('/(tabs)/billing')}>
          <View style={[styles.actionIcon, { backgroundColor: colors.primaryContainer }]}>
            <ReceiptIndianRupee color={colors.primary} size={20} />
          </View>
          <Text style={styles.actionLabel}>New Bill</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionTile} onPress={() => router.push('/expenses')}>
          <View style={[styles.actionIcon, { backgroundColor: colors.saffronContainer }]}>
            <Receipt color={colors.saffron} size={20} />
          </View>
          <Text style={styles.actionLabel}>Expenses</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionTile} onPress={() => router.push('/reports')}>
          <View style={[styles.actionIcon, { backgroundColor: colors.royalBlueContainer }]}>
            <BarChart3 color={colors.royalBlue} size={20} />
          </View>
          <Text style={styles.actionLabel}>Reports</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionTile} onPress={() => router.push('/settings')}>
          <View style={[styles.actionIcon, { backgroundColor: colors.violetContainer }]}>
            <Settings color={colors.violet} size={20} />
          </View>
          <Text style={styles.actionLabel}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Ask AI Shortcut */}
      <TouchableOpacity style={styles.aiBanner} onPress={() => router.push('/(tabs)/assistant')}>
        <Sparkles color={colors.violet} size={20} />
        <Text style={styles.aiBannerText}>Ask Kirana AI about sales, stock, or udhaar</Text>
      </TouchableOpacity>

      {/* Low Stock Alerts */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <AlertTriangle color={colors.warning} size={18} />
            <Text style={styles.cardTitle}>{t.dashboard.lowStockAlerts}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/inventory')}>
            <Text style={styles.link}>See all</Text>
          </TouchableOpacity>
        </View>
        {lowStock.length === 0 ? (
          <Text style={styles.muted}>All products are well stocked.</Text>
        ) : (
          lowStock.map((p) => (
            <View key={p.id} style={styles.listRow}>
              <Text style={styles.rowTitle}>{p.name}</Text>
              <Text style={styles.warningBadge}>
                {p.stock_quantity} {p.unit}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Recent Transactions */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{t.dashboard.recentTransactions}</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/billing')}>
            <Text style={styles.link}>New Bill</Text>
          </TouchableOpacity>
        </View>
        {recentSales.length === 0 ? (
          <Text style={styles.muted}>No bills yet today.</Text>
        ) : (
          recentSales.map((s) => (
            <View key={s.id} style={styles.listRow}>
              <View>
                <Text style={styles.rowTitle}>{s.invoice_number}</Text>
                <Text style={styles.muted}>{s.payment_method.toUpperCase()}</Text>
              </View>
              <Text style={styles.amountText}>{formatINR(Number(s.total_amount))}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 32 },
  heroCard: {
    backgroundColor: colors.sidebar,
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  greeting: { color: colors.sidebarMuted, fontSize: 13, fontWeight: '500' },
  shopName: { color: colors.onSidebar, fontSize: 20, fontWeight: '700', marginTop: 2 },
  heroMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: spacing.lg,
  },
  heroLabel: { color: colors.sidebarMuted, fontSize: 12 },
  heroValue: { color: colors.onSidebar, fontSize: 28, fontWeight: '700', marginTop: 2 },
  ordersPill: {
    backgroundColor: colors.sidebarHover,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  ordersText: { color: colors.onSidebar, fontSize: 12, fontWeight: '600' },
  actionsGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  actionTile: {
    flex: 1,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingVertical: spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 12, fontWeight: '600', color: colors.onSurface },
  aiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.violetContainer,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  aiBannerText: { color: colors.onVioletContainer, fontSize: 13, fontWeight: '600', flex: 1 },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.onSurface },
  link: { fontSize: 13, fontWeight: '600', color: colors.primary },
  muted: { fontSize: 12, color: colors.onSurfaceVariant },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainerLow,
  },
  rowTitle: { fontSize: 14, fontWeight: '600', color: colors.onSurface },
  warningBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onWarningContainer,
    backgroundColor: colors.warningContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  amountText: { fontSize: 15, fontWeight: '700', color: colors.primary },
});
