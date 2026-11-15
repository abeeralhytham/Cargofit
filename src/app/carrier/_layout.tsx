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

export default function CarrierLayout() {
  const t = useT()
  const { profile } = useAuth()

  if (!canAccessRole(profile, 'carrier')) {
    return <Redirect href={deniedRoleHref(profile)} />
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text },
        ...stackBackOptions(dashboardHref('carrier')),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="my-vehicles"
        options={{
          ...stackBackOptions('/carrier/vehicles'),
          title: t('carrier.vehiclesTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="add-vehicle"
        options={{
          ...stackBackOptions('/carrier/my-vehicles'),
          title: t('carrier.addVehicleTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="my-trips"
        options={{
          ...stackBackOptions('/carrier/trips'),
          title: t('carrier.tripsTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="add-trip"
        options={{
          ...stackBackOptions('/carrier/my-trips'),
          title: t('carrier.addTripTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="trips/[id]"
        options={{
          ...stackBackOptions('/carrier/trips'),
          title: t('carrier.tripDetailsTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="requests/[id]"
        options={{
          ...stackBackOptions('/carrier/browse'),
          title: t('carrier.requestTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="submit-offer"
        options={{
          ...stackBackOptions('/carrier/browse'),
          title: t('carrier.submitOfferTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="my-offers"
        options={{
          ...stackBackOptions(dashboardHref('carrier')),
          title: t('carrier.offersTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="offers/[id]"
        options={{
          ...stackBackOptions('/carrier/my-offers'),
          title: t('carrier.offerDetailsTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="shipments/[id]"
        options={{
          ...stackBackOptions(dashboardHref('carrier')),
          title: t('carrier.shipmentTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="verification"
        options={{
          ...stackBackOptions('/carrier/profile'),
          title: t('carrier.verificationScreenTitle'),
          ...iceHeader,
        }}
      />
    </Stack>
  )
}
