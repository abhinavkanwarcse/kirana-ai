import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@kirana/shared';
import { MobileShopProvider } from '../src/lib/shop-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MobileShopProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.sidebar },
            headerTintColor: colors.onSidebar,
            headerTitleStyle: { fontWeight: '700' },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="expenses" options={{ title: 'Expenses' }} />
          <Stack.Screen name="reports" options={{ title: 'Reports & Profit' }} />
          <Stack.Screen name="settings" options={{ title: 'Shop Settings' }} />
        </Stack>
      </MobileShopProvider>
    </SafeAreaProvider>
  );
}
