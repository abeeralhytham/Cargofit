/**
 * TODO (UC-03) — Create a shipment request
 *
 * Fields: pickup_address, pickup_city, destination_address, destination_city,
 * preferred_pickup_date. Leave pickup_lat, pickup_lng, destination_lat, and
 * destination_lng null until maps are added. They are nullable columns.
 *
 * Then one or more packages: length_cm, width_cm, height_cm, weight_kg,
 * quantity, description. Set dimension_source to 'manual'.
 *
 * There is no create RPC. Insert the request with customer_id = auth.uid()
 * and only the columns granted in src/lib/queries/requests.ts. Then insert
 * packages while the request is still 'open' (src/lib/queries/packages.ts).
 *
 * The database rejects a preferred_pickup_date in the past, and it rejects
 * a pickup address equal to the destination address. Package sides and
 * weight must be > 0. quantity must be >= 1.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 */

import { Text } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { text } from '@/theme/typography'

export default function NewRequestScreen() {
  return (
    <Screen bottomInset={108}>
      <Text style={text.title}>{en.customer.newRequestTitle}</Text>
      <EmptyState title={en.common.comingSoon} message={en.customer.newRequestHint} />
    </Screen>
  )
}
