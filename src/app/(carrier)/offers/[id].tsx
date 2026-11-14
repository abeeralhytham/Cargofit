import { useLocalSearchParams } from 'expo-router'

import { CarrierOfferDetails } from '@/components/carrier/CarrierOfferDetails'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function CarrierOfferDetailsScreen() {
  const params = useLocalSearchParams<{ id?: string }>()
  const offerId = Array.isArray(params.id) ? params.id[0] : (params.id ?? '')

  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierOfferDetails offerId={offerId} />
    </Screen>
  )
}
