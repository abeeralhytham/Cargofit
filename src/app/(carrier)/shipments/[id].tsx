/**
 * TODO (UC-07, UC-13) — Shipment tracking
 *
 * The route id is shipment_requests.id (the argument to advance_shipment_status).
 * Show the status_history timeline, ordered by changed_at. The table is
 * read-only for the app.
 *
 * The assigned carrier moves the shipment with
 * supabase.rpc('advance_shipment_status', { p_request }).
 * It returns the new request_status.
 * The only path is confirmed → picked_up → in_transit → delivered.
 * Only the carrier on the accepted offer may call it.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 * See src/lib/queries/status.ts.
 */

import { useLocalSearchParams } from 'expo-router'
import { Text } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { text } from '@/theme/typography'

export default function ShipmentScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Array.isArray(rawId) ? rawId[0] : (rawId ?? '')

  return (
    <Screen edges={['bottom']}>
      <Text style={text.title}>{en.carrier.shipmentTitle}</Text>
      <Text style={text.caption}>{en.common.sampleId} {id}</Text>
      <EmptyState title={en.common.comingSoon} message={en.carrier.shipmentHint} />
    </Screen>
  )
}
