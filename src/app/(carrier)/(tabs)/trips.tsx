import { CarrierTrips } from '@/components/carrier/CarrierTrips'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

/** Tab shortcut to the same trips list used from Carrier Home. */
export default function TripsTabScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CarrierTrips />
    </Screen>
  )
}
