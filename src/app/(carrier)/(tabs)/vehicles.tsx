import { CarrierVehicles } from '@/components/carrier/CarrierVehicles'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

/** Tab shortcut to the same vehicles list used from Carrier Home. */
export default function VehiclesTabScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CarrierVehicles />
    </Screen>
  )
}
