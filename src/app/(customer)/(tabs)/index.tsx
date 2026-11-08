/**
 * TODO (UC-04) — My requests
 *
 * List this customer's shipment_requests. Read them in src/lib/queries/requests.ts.
 * Show status with StatusBadge. Values: open, offered, confirmed, picked_up,
 * in_transit, delivered, cancelled.
 *
 * Edit with a direct update only while status is 'open'. Granted columns:
 * pickup_address, pickup_city, pickup_lat, pickup_lng, destination_address,
 * destination_city, destination_lat, destination_lng, preferred_pickup_date.
 * Do not write status, accepted_offer_id, cancel_reason, or cancelled_by.
 *
 * If status is 'offered' and the customer wants to edit, call
 * supabase.rpc('reopen_request', { p_request }) first. It rejects pending
 * offers and sets the request back to 'open'.
 *
 * Cancel with supabase.rpc('cancel_request', { p_request, p_reason }).
 * A customer may cancel when status is 'open', 'offered', or 'confirmed'.
 * After pickup the database rejects the call.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 * Pull-to-refresh on the list.
 */

import { router } from 'expo-router'
import { Text } from 'react-native'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { text } from '@/theme/typography'

export default function MyRequestsScreen() {
  return (
    <Screen>
      <Text style={text.title}>{en.customer.requestsTitle}</Text>
      <EmptyState title={en.common.comingSoon} message={en.customer.requestsHint} />
      <Button
        label={en.common.openSample}
        onPress={() =>
          router.push({
            pathname: '/(customer)/requests/[id]',
            params: { id: 'sample' },
          })
        }
      />
    </Screen>
  )
}
