import { Stack } from 'expo-router'

import { stackBackOptions } from '@/components/shared/BackButton'
import { useT } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'

export const unstable_settings = {
  anchor: '(tabs)',
}

export default function CustomerLayout() {
  const t = useT()
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text },
        ...stackBackOptions('/(customer)/(tabs)'),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="my-requests"
        options={{
          title: t('customer.requestsTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen
        name="requests/[id]"
        options={{
          title: t('customer.requestDetailsTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
    </Stack>
  )
}
