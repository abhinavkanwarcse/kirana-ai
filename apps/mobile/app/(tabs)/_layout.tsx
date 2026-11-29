import { Tabs } from 'expo-router';
import { Home, ReceiptIndianRupee, Package, Users, Sparkles } from 'lucide-react-native';
import { colors } from '@kirana/shared';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.sidebar },
        headerTintColor: colors.onSidebar,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: colors.surfaceContainerLowest,
          borderTopColor: colors.outlineVariant,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: 'Kirana AI',
          tabBarIcon: ({ color, size }) => <Home color={String(color)} size={size} />,
        }}
      />
      <Tabs.Screen
        name="billing"
        options={{
          title: 'Billing',
          headerTitle: 'Quick Billing',
          tabBarIcon: ({ color, size }) => <ReceiptIndianRupee color={String(color)} size={size} />,
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: 'Inventory',
          headerTitle: 'Products & Stock',
          tabBarIcon: ({ color, size }) => <Package color={String(color)} size={size} />,
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: 'Customers',
          headerTitle: 'Customers & Udhaar',
          tabBarIcon: ({ color, size }) => <Users color={String(color)} size={size} />,
        }}
      />
      <Tabs.Screen
        name="assistant"
        options={{
          title: 'AI Assistant',
          headerTitle: 'Kirana AI Assistant',
          tabBarIcon: ({ color, size }) => <Sparkles color={String(color)} size={size} />,
        }}
      />
    </Tabs>
  );
}
