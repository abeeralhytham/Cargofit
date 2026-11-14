import { CarrierVerification } from '@/components/carrier/CarrierVerification'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

/** Carrier license verification status. Local mock state only until Supabase admin review is wired. */
export default function CarrierVerificationScreen() {
  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierVerification />
    </Screen>
  )
}
