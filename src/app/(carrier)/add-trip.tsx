import { CarrierAddTrip } from '@/components/carrier/CarrierAddTrip'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function AddTripScreen() {
  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierAddTrip />
    </Screen>
  )
}
