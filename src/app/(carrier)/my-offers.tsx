import { CarrierOffers } from '@/components/carrier/CarrierOffers'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function MyOffersScreen() {
  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierOffers />
    </Screen>
  )
}
