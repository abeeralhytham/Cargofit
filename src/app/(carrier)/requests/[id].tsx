import { useLocalSearchParams } from 'expo-router'

import { CarrierRequestDetails } from '@/components/carrier/CarrierRequestDetails'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function CarrierRequestScreen() {
  const params = useLocalSearchParams<{ id: string; tripId?: string }>()
  const id = Array.isArray(params.id) ? params.id[0] : (params.id ?? '')
  const tripId = Array.isArray(params.tripId) ? params.tripId[0] : (params.tripId ?? '')

  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierRequestDetails requestId={id} tripId={tripId} />
    </Screen>
  )
}
