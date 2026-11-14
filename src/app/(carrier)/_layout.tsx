import { Stack } from 'expo-router'

import { stackBackOptions } from '@/components/shared/BackButton'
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
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text },
        ...stackBackOptions('/(carrier)/(tabs)'),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="my-vehicles"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)/vehicles'),
          title: t('carrier.vehiclesTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="add-vehicle"
        options={{
          ...stackBackOptions('/(carrier)/my-vehicles'),
          title: t('carrier.addVehicleTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="my-trips"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)/trips'),
          title: t('carrier.tripsTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="add-trip"
        options={{
          ...stackBackOptions('/(carrier)/my-trips'),
          title: t('carrier.addTripTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="trips/[id]"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)/trips'),
          title: t('carrier.tripDetailsTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="requests/[id]"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)/browse'),
          title: t('carrier.requestTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="submit-offer"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)/browse'),
          title: t('carrier.submitOfferTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="my-offers"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)'),
          title: t('carrier.offersTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="offers/[id]"
        options={{
          ...stackBackOptions('/(carrier)/my-offers'),
          title: t('carrier.offerDetailsTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="shipments/[id]"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)'),
          title: t('carrier.shipmentTitle'),
          ...iceHeader,
        }}
      />
      <Stack.Screen
        name="verification"
        options={{
          ...stackBackOptions('/(carrier)/(tabs)/profile'),
          title: t('carrier.verificationScreenTitle'),
          ...iceHeader,
        }}
      />
    </Stack>
  )
}
