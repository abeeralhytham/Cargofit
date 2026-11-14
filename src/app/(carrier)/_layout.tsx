import { Stack } from 'expo-router'

import { stackBackOptions } from '@/components/shared/BackButton'
import { useT } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'

export const unstable_settings = {
  anchor: '(tabs)',
}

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
          title: t('carrier.vehiclesTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen
        name="add-vehicle"
        options={{
          title: t('carrier.addVehicleTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen
        name="my-trips"
        options={{
          title: t('carrier.tripsTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen
        name="add-trip"
        options={{
          title: t('carrier.addTripTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen
        name="trips/[id]"
        options={{
          title: t('carrier.tripDetailsTitle'),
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
          title: t('carrier.requestTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen
        name="submit-offer"
        options={{
          title: t('carrier.submitOfferTitle'),
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen name="shipments/[id]" options={{ title: t('carrier.shipmentTitle') }} />
      <Stack.Screen
        name="verification"
        options={{
          title: t('carrier.verificationScreenTitle'),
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
