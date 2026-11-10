import { router, Stack } from 'expo-router'

import { BackButton } from '@/components/shared/BackButton'
import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'

export const unstable_settings = {
  anchor: '(tabs)',
}

export default function CustomerLayout() {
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
      <Stack.Screen
        name="my-requests"
        options={{
          title: en.customer.requestsTitle,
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
          title: en.customer.requestDetailsTitle,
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
