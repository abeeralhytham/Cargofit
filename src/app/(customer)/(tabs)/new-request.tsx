/**
 * UC-03 — Create a shipment request.
 * The form lives in CustomerNewRequest. Writes go through src/lib/queries.
 */

import { CustomerNewRequest } from '@/components/customer/CustomerNewRequest'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function NewRequestScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CustomerNewRequest />
    </Screen>
  )
}
