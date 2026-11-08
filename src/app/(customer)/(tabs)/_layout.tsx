import { Tabs } from 'expo-router'

import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'

export default function CustomerTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface },
      }}
    >
      <Tabs.Screen name="index" options={{ title: en.tabs.requests }} />
      <Tabs.Screen name="new-request" options={{ title: en.tabs.newRequest }} />
      <Tabs.Screen name="profile" options={{ title: en.tabs.profile }} />
    </Tabs>
  )
}
