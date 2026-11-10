import { router, Stack } from 'expo-router'

import { BackButton } from '@/components/shared/BackButton'
import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'

export const unstable_settings = {
  anchor: '(tabs)',
}

export default function CarrierLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text },
        headerLeft: ({ canGoBack }) => (canGoBack ? <BackButton onPress={() => router.back()} /> : null),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="trips/[id]" options={{ title: en.carrier.tripDetailsTitle }} />
      <Stack.Screen name="shipments/[id]" options={{ title: en.carrier.shipmentTitle }} />
    </Stack>
  )
}
