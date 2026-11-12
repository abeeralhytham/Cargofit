import { CarrierTrips } from '@/components/carrier/CarrierTrips'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function MyTripsScreen() {
  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierTrips />
    </Screen>
  )
}
