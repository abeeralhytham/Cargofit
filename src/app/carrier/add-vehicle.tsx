import { CarrierAddVehicle } from '@/components/carrier/CarrierAddVehicle'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function AddVehicleScreen() {
  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierAddVehicle />
    </Screen>
  )
}
