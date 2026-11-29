import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radii, spacing, SUPPORTED_LANGUAGES } from '@kirana/shared';
import { useMobileShop } from '../src/lib/shop-context';

export default function MobileSettingsScreen() {
  const { shop, profile, language, setLanguage, signOut } = useMobileShop();

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Shop Profile</Text>
        <Text style={styles.value}>{shop?.name}</Text>
        <Text style={styles.muted}>{shop?.city} • Owner: {profile?.full_name}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Language (9 Languages)</Text>
        <View style={styles.langGrid}>
          {SUPPORTED_LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              onPress={() => setLanguage(l.code)}
              style={[styles.langPill, language === l.code && styles.langPillActive]}
            >
              <Text style={[styles.langText, language === l.code && styles.langTextActive]}>
                {l.nativeName}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.lg,
    gap: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.onSurface },
  value: { fontSize: 15, fontWeight: '600', color: colors.primary },
  muted: { fontSize: 13, color: colors.onSurfaceVariant },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  langPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  langPillActive: { borderColor: colors.primary, backgroundColor: colors.primaryContainer },
  langText: { fontSize: 13, color: colors.onSurface },
  langTextActive: { color: colors.onPrimaryContainer, fontWeight: '700' },
  logoutBtn: {
    backgroundColor: colors.errorContainer,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: colors.onErrorContainer, fontSize: 15, fontWeight: '700' },
});
