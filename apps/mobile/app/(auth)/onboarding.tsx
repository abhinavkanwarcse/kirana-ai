import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Store } from 'lucide-react-native';
import { colors, radii, spacing, shopOnboardingSchema } from '@kirana/shared';
import { supabase } from '../../src/lib/supabase';
import { useMobileShop } from '../../src/lib/shop-context';

export default function MobileOnboardingScreen() {
  const router = useRouter();
  const { refreshShop } = useMobileShop();
  const [shopName, setShopName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreateShop() {
    setError(null);
    const parsed = shopOnboardingSchema.safeParse({ shopName, city, phone, defaultLanguage: 'en' });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid shop details');
      return;
    }

    setLoading(true);
    try {
      const { error: rpcError } = await supabase.rpc('create_shop_with_owner', {
        p_name: parsed.data.shopName,
        p_city: parsed.data.city,
        p_address: null,
        p_phone: parsed.data.phone || null,
        p_upi_id: null,
        p_default_language: 'en',
      });
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      await refreshShop();
      router.replace('/(tabs)');
    } catch {
      setError('Unable to create shop right now.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.card}>
          <View style={styles.iconBox}>
            <Store color={colors.primary} size={24} />
          </View>
          <Text style={styles.title}>Set up your Kirana Store</Text>
          <Text style={styles.subtitle}>Create your shop profile to start billing.</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Shop Name</Text>
          <TextInput
            style={styles.input}
            value={shopName}
            onChangeText={setShopName}
            placeholder="Sharma Kirana Store"
            placeholderTextColor={colors.mutedText}
          />

          <Text style={styles.label}>City / Town</Text>
          <TextInput
            style={styles.input}
            value={city}
            onChangeText={setCity}
            placeholder="Pune"
            placeholderTextColor={colors.mutedText}
          />

          <Text style={styles.label}>Shop Phone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="9823012345"
            placeholderTextColor={colors.mutedText}
            keyboardType="phone-pad"
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleCreateShop}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.buttonText}>Create Shop Profile</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.xl,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.onSurface },
  subtitle: { fontSize: 14, color: colors.onSurfaceVariant, marginTop: 4, marginBottom: spacing.lg },
  errorBox: {
    backgroundColor: colors.errorContainer,
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.onErrorContainer, fontSize: 13 },
  label: { fontSize: 12, fontWeight: '600', color: colors.onSurface, marginBottom: 6, marginTop: 10 },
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
  button: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.onPrimary, fontSize: 15, fontWeight: '600' },
});
