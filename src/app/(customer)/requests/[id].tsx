/**
 * TODO (UC-04, UC-05, UC-06, UC-07) — Request details
 *
 * The route id is shipment_requests.id.
 * Load the request, its packages, offers, and status_history.
 *
 * Offers: supabase.rpc('get_offers', { p_request }).
 * Returns offer_id, carrier_name, carrier_phone, vehicle_type, price_sar,
 * proposed_pickup_at, status — pending and accepted only, lowest price first.
 * Accept: supabase.rpc('accept_offer', { p_offer }). The function confirms
 * the request, rejects the other pending offers, and reduces trip capacity.
 * Do not repeat that work on the client.
 *
 * Timeline: select status_history (read only) ordered by changed_at.
 * Edit and cancel: same rules as My requests. See src/lib/queries/requests.ts.
 * Reads live in requests.ts, packages.ts, offers.ts, and status.ts.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 */

import { useLocalSearchParams } from 'expo-router'
import { Text } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { text } from '@/theme/typography'

export default function RequestDetailsScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Array.isArray(rawId) ? rawId[0] : (rawId ?? '')

  return (
    <Screen edges={['bottom']}>
      <Text style={text.title}>{en.customer.requestDetailsTitle}</Text>
      <Text style={text.caption}>{en.common.sampleId} {id}</Text>
      <EmptyState title={en.common.comingSoon} message={en.customer.requestDetailsHint} />
    </Screen>
  )
}
