/**
 * TODO (UC-10, UC-11) — Compatible requests
 *
 * Let the carrier pick one of their trips with status 'active', then call
 * supabase.rpc('compatible_requests', { p_trip }).
 * Returns request_id, pickup_city, destination_city, preferred_pickup_date,
 * package_count, total_weight_kg, total_volume_m3, route_rank,
 * days_from_departure, offer_sent.
 * route_rank is 0 when both cities match, 1 when one matches, 2 otherwise.
 * The function raises if the trip is missing, not theirs, or not active.
 * Do not reimplement request_fits_trip on the client.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 * Pull-to-refresh on the list.
 */

import { Text } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'
import { text } from '@/theme/typography'

export default function BrowseScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <Text style={text.title}>{en.carrier.browseTitle}</Text>
      <EmptyState title={en.common.comingSoon} message={en.carrier.browseHint} />
    </Screen>
  )
}
