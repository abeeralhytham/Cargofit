import { Redirect, Stack } from 'expo-router'

import { canAccessRole, dashboardHref, deniedRoleHref } from '@/components/auth/auth-role'
import { stackBackOptions } from '@/components/shared/BackButton'
import { useAuth } from '@/providers/auth-provider'
import { useT } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'

export const unstable_settings = {
  anchor: '(tabs)',
}

const iceHeader = {
  headerStyle: { backgroundColor: colors.ice },
  headerTintColor: colors.petrol,
  headerTitleStyle: { color: colors.petrol },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.ice },
} as const

export default function CustomerLayout() {
  const t = useT()
  const { profile } = useAuth()

  if (!canAccessRole(profile, 'customer')) {
    return <Redirect href={deniedRoleHref(profile)} />
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text },
        ...stackBackOptions(dashboardHref('customer')),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="my-requests"
        options={{
          ...stackBackOptions(dashboardHref('customer')),
          title: t('customer.requestsTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="requests/[id]"
        options={{
          ...stackBackOptions('/customer/my-requests'),
          title: t('customer.requestDetailsTitle'),
          ...iceHeader,
        }}
      />
    </Stack>
  )
}
