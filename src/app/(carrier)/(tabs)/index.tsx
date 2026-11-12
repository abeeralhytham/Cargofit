import { CarrierHome } from '@/components/carrier/CarrierHome'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function CarrierHomeScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CarrierHome />
    </Screen>
  )
}
