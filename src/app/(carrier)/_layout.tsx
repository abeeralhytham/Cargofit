import { Stack } from 'expo-router'

import { stackBackOptions } from '@/components/shared/BackButton'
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
        ...stackBackOptions('/(carrier)/(tabs)'),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="my-vehicles"
        options={{
          title: en.carrier.vehiclesTitle,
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
          title: en.carrier.addVehicleTitle,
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
          title: en.carrier.tripsTitle,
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
          title: en.carrier.addTripTitle,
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
          title: en.carrier.tripDetailsTitle,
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
          title: en.carrier.requestTitle,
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
          title: en.carrier.submitOfferTitle,
          headerStyle: { backgroundColor: colors.ice },
          headerTintColor: colors.petrol,
          headerTitleStyle: { color: colors.petrol },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ice },
        }}
      />
      <Stack.Screen name="shipments/[id]" options={{ title: en.carrier.shipmentTitle }} />
      <Stack.Screen
        name="verification"
        options={{
          title: en.carrier.verificationScreenTitle,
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
