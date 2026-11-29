import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { colors, radii, spacing, formatINR, calculateProfitMetrics } from '@kirana/shared';
import { supabase } from '../src/lib/supabase';
import { useMobileShop } from '../src/lib/shop-context';

export default function MobileReportsScreen() {
  const { shop } = useMobileShop();
  const [revenue, setRevenue] = useState(0);
  const [cogs, setCogs] = useState(0);
  const [expenses, setExpenses] = useState(0);

  useEffect(() => {
    if (!shop?.id) return;
    const shopId = shop.id;
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    async function load() {
      const [{ data: salesRows }, { data: expRows }] = await Promise.all([
        supabase
          .from('sales')
          .select('total_amount, sale_items(quantity, purchase_price_snapshot)')
          .eq('shop_id', shopId)
          .gte('created_at', startOfMonth.toISOString()),
        supabase
          .from('expenses')
          .select('amount')
          .eq('shop_id', shopId)
          .gte('expense_date', startOfMonth.toISOString().slice(0, 10)),
      ]);

      let rev = 0;
      let cost = 0;
      for (const s of (salesRows ?? []) as {
        total_amount: number;
        sale_items?: { quantity: number; purchase_price_snapshot: number }[];
      }[]) {
        rev += Number(s.total_amount || 0);
        for (const it of s.sale_items ?? []) {
          cost += Number(it.purchase_price_snapshot || 0) * Number(it.quantity || 0);
        }
      }
      const exp = (expRows ?? []).reduce((a, e) => a + Number(e.amount || 0), 0);
      setRevenue(rev);
      setCogs(cost);
      setExpenses(exp);
    }

    load();
  }, [shop?.id]);

  const metrics = calculateProfitMetrics({ revenue, cogs, expenses });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
      <Text style={styles.heading}>This Month Summary</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Total Revenue (Sales)</Text>
        <Text style={styles.val}>{formatINR(metrics.revenue)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Cost of Goods Sold (COGS)</Text>
        <Text style={styles.val}>{formatINR(metrics.cogs)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Estimated Gross Profit</Text>
        <Text style={[styles.val, { color: colors.primary }]}>{formatINR(metrics.grossProfit)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Operating Expenses</Text>
        <Text style={[styles.val, { color: colors.saffron }]}>{formatINR(metrics.expenses)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Estimated Net Profit</Text>
        <Text style={[styles.val, { color: colors.violet }]}>{formatINR(metrics.netProfit)}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  heading: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.lg,
  },
  label: { fontSize: 13, color: colors.onSurfaceVariant },
  val: { fontSize: 22, fontWeight: '700', color: colors.onSurface, marginTop: 4 },
});
