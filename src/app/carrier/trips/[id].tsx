import { useLocalSearchParams } from 'expo-router'

import { CarrierTripDetails } from '@/components/carrier/CarrierTripDetails'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function TripDetailsScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Array.isArray(rawId) ? rawId[0] : (rawId ?? '')

  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierTripDetails tripId={id} />
    </Screen>
  )
}
