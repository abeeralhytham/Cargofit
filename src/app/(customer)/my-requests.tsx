import { CustomerRequests } from '@/components/customer/CustomerRequests'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function RequestsScreen() {
  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CustomerRequests />
    </Screen>
  )
}
