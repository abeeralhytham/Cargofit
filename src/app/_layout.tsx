import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { WebPhoneFrame } from '@/components/shared/WebPhoneFrame'
import { AuthProvider, useAuth } from '@/providers/auth-provider'
import { AppLocaleProvider, useAppLocale } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'

// Both role homes are `/`, so there is no src/app/index.tsx. Signed-out users start here.
export const unstable_settings = {
  anchor: '(auth)',
}

export default function RootLayout() {
  return (
    <AppLocaleProvider>
      <RootShell />
    </AppLocaleProvider>
  )
}

function RootShell() {
  const { direction, locale } = useAppLocale()

  return (
    <AuthProvider>
      <WebPhoneFrame direction={direction}>
        {/* Remount screens on locale change so `t()` copy and RTL refresh in preview/dev. */}
        <View key={locale} style={styles.fill}>
          <StatusBar style="dark" />
          <RootNavigator />
        </View>
      </WebPhoneFrame>
    </AuthProvider>
  )
}

function RootNavigator() {
  const { loading, profile, isPreview } = useAuth()

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.accent} />
      </View>
    )
  }

  const signedIn = (isPreview || profile !== null) && profile?.account_status !== 'suspended'
  const isCustomer = signedIn && profile?.role === 'customer'
  const isCarrier = signedIn && profile?.role === 'carrier'

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected
        guard={!isCustomer && !isCarrier}
        redirectTo={isCustomer ? '/(customer)/(tabs)' : '/(carrier)/(tabs)'}
      >
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={isCustomer} redirectTo={isCarrier ? '/(carrier)/(tabs)' : '/welcome'}>
        <Stack.Screen name="(customer)" />
      </Stack.Protected>
      <Stack.Protected guard={isCarrier} redirectTo={isCustomer ? '/(customer)/(tabs)' : '/welcome'}>
        <Stack.Screen name="(carrier)" />
      </Stack.Protected>
    </Stack>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
})
