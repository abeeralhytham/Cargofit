/**
 * Customer home.
 * The shipment list is src/app/(customer)/my-requests.tsx.
 * Edit and cancel rules stay in src/lib/queries/requests.ts and the request details screen.
 */

import { CustomerHome } from '@/components/customer/CustomerHome'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function MyRequestsScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CustomerHome />
    </Screen>
  )
}
