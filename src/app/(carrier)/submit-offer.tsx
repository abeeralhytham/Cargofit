import { useLocalSearchParams } from 'expo-router'

import { CarrierSubmitOffer } from '@/components/carrier/CarrierSubmitOffer'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function SubmitOfferScreen() {
  const params = useLocalSearchParams<{ requestId?: string; tripId?: string }>()
  const requestId = Array.isArray(params.requestId) ? params.requestId[0] : (params.requestId ?? '')
  const tripId = Array.isArray(params.tripId) ? params.tripId[0] : (params.tripId ?? '')

  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierSubmitOffer requestId={requestId} tripId={tripId} />
    </Screen>
  )
}
