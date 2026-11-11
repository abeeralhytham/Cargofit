import { CustomerProfile } from '@/components/customer/CustomerProfile'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

/** Customer profile. Name, email, and phone edits stay in the local preview store. */
export default function CustomerProfileScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CustomerProfile />
    </Screen>
  )
}
