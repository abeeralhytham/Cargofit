import { CarrierVehicles } from '@/components/carrier/CarrierVehicles'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function MyVehiclesScreen() {
  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierVehicles />
    </Screen>
  )
}
