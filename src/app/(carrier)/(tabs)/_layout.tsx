import { Tabs } from 'expo-router'

import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'

export default function CarrierTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface },
      }}
    >
      <Tabs.Screen name="index" options={{ title: en.tabs.trips }} />
      <Tabs.Screen name="browse" options={{ title: en.tabs.browse }} />
      <Tabs.Screen name="offers" options={{ title: en.tabs.offers }} />
      <Tabs.Screen name="vehicles" options={{ title: en.tabs.vehicles }} />
      <Tabs.Screen name="profile" options={{ title: en.tabs.profile }} />
    </Tabs>
  )
}
