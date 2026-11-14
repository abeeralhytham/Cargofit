import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { WebPhoneFrame } from '@/components/shared/WebPhoneFrame'
import { AuthProvider, useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'

// Both role homes are `/`, so there is no src/app/index.tsx. Signed-out users start here.
export const unstable_settings = {
  anchor: '(auth)',
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <WebPhoneFrame>
        <StatusBar style="dark" />
        <RootNavigator />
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
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
})
