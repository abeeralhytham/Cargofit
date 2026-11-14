import { CarrierProfile } from '@/components/carrier/CarrierProfile'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

/** Carrier profile. Uses the local mock session until Supabase profile wiring is ready. */
export default function CarrierProfileScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CarrierProfile />
    </Screen>
  )
}
